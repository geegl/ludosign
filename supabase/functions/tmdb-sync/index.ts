import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"
import { Deno } from "https://deno.land/std@0.168.0/node/global.ts"

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
}

interface TMDBMovie {
  id: number
  title: string
  overview: string
  release_date: string
  poster_path: string
  backdrop_path: string
  vote_average: number
  vote_count: number
  popularity: number
  genre_ids: number[]
  adult: boolean
  original_language: string
  original_title: string
  video: boolean
}

interface TMDBResponse {
  page: number
  results: TMDBMovie[]
  total_pages: number
  total_results: number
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

    // Fetch different movie categories
    const categories = [
      { name: "now_playing", endpoint: "now_playing" },
      { name: "popular", endpoint: "popular" },
      { name: "upcoming", endpoint: "upcoming" },
      { name: "top_rated", endpoint: "top_rated" },
    ]

    let totalProcessed = 0

    for (const category of categories) {
      console.log(`Processing ${category.name} movies...`)

      // Fetch multiple pages for better coverage
      for (let page = 1; page <= 3; page++) {
        const tmdbUrl = `https://api.themoviedb.org/3/movie/${category.endpoint}?api_key=${tmdbApiKey}&page=${page}&language=en-US`

        const response = await fetch(tmdbUrl)
        if (!response.ok) {
          console.error(`TMDB API error for ${category.name} page ${page}:`, response.status)
          continue
        }

        const data: TMDBResponse = await response.json()

        // Process each movie
        for (const movie of data.results) {
          // Check if movie already exists
          const { data: existingMovie } = await supabaseClient
            .from("movies")
            .select("id")
            .eq("tmdb_id", movie.id)
            .single()

          if (existingMovie) {
            // Update existing movie
            await supabaseClient
              .from("movies")
              .update({
                title: movie.title,
                overview: movie.overview,
                release_date: movie.release_date,
                poster_path: movie.poster_path,
                backdrop_path: movie.backdrop_path,
                vote_average: movie.vote_average,
                vote_count: movie.vote_count,
                popularity: movie.popularity,
                genre_ids: movie.genre_ids,
                category: category.name,
                updated_at: new Date().toISOString(),
              })
              .eq("tmdb_id", movie.id)
          } else {
            // Insert new movie
            await supabaseClient.from("movies").insert({
              tmdb_id: movie.id,
              title: movie.title,
              overview: movie.overview,
              release_date: movie.release_date,
              poster_path: movie.poster_path,
              backdrop_path: movie.backdrop_path,
              vote_average: movie.vote_average,
              vote_count: movie.vote_count,
              popularity: movie.popularity,
              genre_ids: movie.genre_ids,
              adult: movie.adult,
              original_language: movie.original_language,
              original_title: movie.original_title,
              video: movie.video,
              category: category.name,
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString(),
            })
          }

          totalProcessed++
        }
      }
    }

    // Log the sync operation
    await supabaseClient.from("cron_jobs").insert({
      job_name: "tmdb_sync",
      status: "completed",
      message: `Processed ${totalProcessed} movies`,
      executed_at: new Date().toISOString(),
    })

    return new Response(
      JSON.stringify({
        success: true,
        message: `Successfully processed ${totalProcessed} movies`,
        processed: totalProcessed,
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      },
    )
  } catch (error) {
    console.error("Error in tmdb-sync:", error)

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
