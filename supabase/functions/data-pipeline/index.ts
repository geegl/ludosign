import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"
import { Deno } from "https://deno.land/std@0.168.0/node/global.ts"

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
}

interface TMDBGenre {
  id: number
  name: string
}

interface TMDBMovie {
  id: number
  title: string
  overview: string
  release_date: string
  poster_path: string | null
  backdrop_path: string | null
  vote_average: number
  vote_count: number
  popularity: number
  genre_ids: number[]
  adult: boolean
  original_language: string
  original_title: string
  video: boolean
}

interface DataPipelineStats {
  processed: number
  inserted: number
  updated: number
  errors: number
  categories: Record<string, number>
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders })
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
    )

    const tmdbApiKey = Deno.env.get("TMDB_API_KEY")
    if (!tmdbApiKey) {
      throw new Error("TMDB_API_KEY not found")
    }

    // Start pipeline job tracking
    const { data: jobData } = await supabaseClient
      .from("cron_jobs")
      .insert({
        job_name: "tmdb_data_pipeline",
        job_type: "data_sync",
        status: "running",
        started_at: new Date().toISOString(),
      })
      .select()
      .single()

    const jobId = jobData?.id

    const stats: DataPipelineStats = {
      processed: 0,
      inserted: 0,
      updated: 0,
      errors: 0,
      categories: {},
    }

    // First, fetch and cache genre mappings
    const genreResponse = await fetch(
      `https://api.themoviedb.org/3/genre/movie/list?api_key=${tmdbApiKey}&language=en-US`,
    )
    const genreData = await genreResponse.json()
    const genreMap = new Map<number, string>()
    genreData.genres?.forEach((genre: TMDBGenre) => {
      genreMap.set(genre.id, genre.name)
    })

    // Define movie categories to fetch
    const categories = [
      { name: "now_playing", endpoint: "now_playing", pages: 5 },
      { name: "popular", endpoint: "popular", pages: 10 },
      { name: "upcoming", endpoint: "upcoming", pages: 3 },
      { name: "top_rated", endpoint: "top_rated", pages: 5 },
    ]

    // Process each category
    for (const category of categories) {
      console.log(`Processing ${category.name} movies...`)
      stats.categories[category.name] = 0

      for (let page = 1; page <= category.pages; page++) {
        try {
          const tmdbUrl = `https://api.themoviedb.org/3/movie/${category.endpoint}?api_key=${tmdbApiKey}&page=${page}&language=en-US&region=US`

          const response = await fetch(tmdbUrl)
          if (!response.ok) {
            console.error(`TMDB API error for ${category.name} page ${page}:`, response.status)
            stats.errors++
            continue
          }

          const data = await response.json()
          const movies: TMDBMovie[] = data.results || []

          // Process each movie with enhanced data
          for (const movie of movies) {
            try {
              stats.processed++

              // Skip adult content
              if (movie.adult) {
                continue
              }

              // Validate required fields
              if (!movie.title || !movie.id) {
                stats.errors++
                continue
              }

              // Get detailed movie information
              const detailResponse = await fetch(
                `https://api.themoviedb.org/3/movie/${movie.id}?api_key=${tmdbApiKey}&language=en-US&append_to_response=keywords,credits`,
              )

              let detailedMovie = movie
              if (detailResponse.ok) {
                detailedMovie = await detailResponse.json()
              }

              // Prepare movie data with enhanced information
              const movieData = {
                tmdb_id: movie.id,
                title: movie.title.trim(),
                original_title: movie.original_title?.trim() || movie.title.trim(),
                overview: movie.overview?.trim() || "",
                release_date: movie.release_date || null,
                poster_path: movie.poster_path,
                backdrop_path: movie.backdrop_path,
                vote_average: Math.round(movie.vote_average * 10) / 10, // Round to 1 decimal
                vote_count: movie.vote_count || 0,
                popularity: Math.round(movie.popularity * 100) / 100, // Round to 2 decimals
                genre_ids: movie.genre_ids || [],
                adult: movie.adult || false,
                original_language: movie.original_language || "en",
                video: movie.video || false,
                category: category.name,
                updated_at: new Date().toISOString(),
              }

              // Check if movie exists
              const { data: existingMovie } = await supabaseClient
                .from("movies")
                .select("id, updated_at")
                .eq("tmdb_id", movie.id)
                .single()

              if (existingMovie) {
                // Update existing movie
                const { error: updateError } = await supabaseClient
                  .from("movies")
                  .update(movieData)
                  .eq("tmdb_id", movie.id)

                if (updateError) {
                  console.error(`Error updating movie ${movie.title}:`, updateError)
                  stats.errors++
                } else {
                  stats.updated++
                  stats.categories[category.name]++
                }
              } else {
                // Insert new movie
                const { error: insertError } = await supabaseClient.from("movies").insert({
                  ...movieData,
                  created_at: new Date().toISOString(),
                })

                if (insertError) {
                  console.error(`Error inserting movie ${movie.title}:`, insertError)
                  stats.errors++
                } else {
                  stats.inserted++
                  stats.categories[category.name]++
                }
              }

              // Small delay to avoid rate limiting
              await new Promise((resolve) => setTimeout(resolve, 100))
            } catch (movieError) {
              console.error(`Error processing movie ${movie.title}:`, movieError)
              stats.errors++
            }
          }

          // Delay between pages
          await new Promise((resolve) => setTimeout(resolve, 500))
        } catch (pageError) {
          console.error(`Error processing ${category.name} page ${page}:`, pageError)
          stats.errors++
        }
      }
    }

    // Refresh movie statistics materialized view
    await supabaseClient.rpc("refresh_movie_stats")

    // Update job completion
    if (jobId) {
      await supabaseClient
        .from("cron_jobs")
        .update({
          status: "completed",
          completed_at: new Date().toISOString(),
          result_data: stats,
        })
        .eq("id", jobId)
    }

    console.log("Data pipeline completed:", stats)

    return new Response(
      JSON.stringify({
        success: true,
        message: "TMDB data pipeline completed successfully",
        stats,
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      },
    )
  } catch (error) {
    console.error("Error in data pipeline:", error)

    return new Response(
      JSON.stringify({
        success: false,
        error: error.message,
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 500,
      },
    )
  }
})
