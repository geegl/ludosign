import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"
import { Deno } from "https://deno.land/std@0.168.0/node/global.ts"

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
}

// Movie-related trending keywords with estimated search volumes
const movieKeywords = [
  { keyword: "movie reviews 2024", volume: 50000, category: "reviews" },
  { keyword: "best movies to watch", volume: 45000, category: "recommendations" },
  { keyword: "new movies in theaters", volume: 40000, category: "releases" },
  { keyword: "upcoming movies", volume: 35000, category: "releases" },
  { keyword: "movie trailers", volume: 30000, category: "trailers" },
  { keyword: "box office hits", volume: 25000, category: "box_office" },
  { keyword: "streaming movies", volume: 28000, category: "streaming" },
  { keyword: "action movies 2024", volume: 22000, category: "genre" },
  { keyword: "comedy movies", volume: 20000, category: "genre" },
  { keyword: "horror movies", volume: 18000, category: "genre" },
  { keyword: "romantic movies", volume: 16000, category: "genre" },
  { keyword: "sci-fi movies", volume: 15000, category: "genre" },
  { keyword: "movie ratings", volume: 14000, category: "ratings" },
  { keyword: "cinema near me", volume: 12000, category: "local" },
  { keyword: "movie tickets", volume: 11000, category: "tickets" },
  { keyword: "film festivals", volume: 8000, category: "festivals" },
  { keyword: "movie awards", volume: 7000, category: "awards" },
  { keyword: "director interviews", volume: 5000, category: "interviews" },
  { keyword: "behind the scenes", volume: 6000, category: "production" },
  { keyword: "movie soundtracks", volume: 4000, category: "music" },
]

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders })
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
    )

    // Start job tracking
    const { data: jobData } = await supabaseClient
      .from("cron_jobs")
      .insert({
        job_name: "update_trending_keywords",
        job_type: "keyword_sync",
        status: "running",
        started_at: new Date().toISOString(),
      })
      .select()
      .single()

    let processed = 0
    let updated = 0
    let inserted = 0

    // Process each keyword
    for (const keywordData of movieKeywords) {
      try {
        processed++

        // Calculate trend score based on volume and randomness for variety
        const trendScore = Math.round((keywordData.volume / 1000 + Math.random() * 20) * 100) / 100

        // Check if keyword exists
        const { data: existingKeyword } = await supabaseClient
          .from("trending_keywords")
          .select("id")
          .eq("keyword", keywordData.keyword)
          .single()

        if (existingKeyword) {
          // Update existing keyword
          const { error: updateError } = await supabaseClient
            .from("trending_keywords")
            .update({
              search_volume: keywordData.volume,
              trend_score: trendScore,
              category: keywordData.category,
              source: "automated",
              updated_at: new Date().toISOString(),
            })
            .eq("keyword", keywordData.keyword)

          if (updateError) {
            console.error(`Error updating keyword ${keywordData.keyword}:`, updateError)
          } else {
            updated++
          }
        } else {
          // Insert new keyword
          const { error: insertError } = await supabaseClient.from("trending_keywords").insert({
            keyword: keywordData.keyword,
            search_volume: keywordData.volume,
            trend_score: trendScore,
            category: keywordData.category,
            source: "automated",
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          })

          if (insertError) {
            console.error(`Error inserting keyword ${keywordData.keyword}:`, insertError)
          } else {
            inserted++
          }
        }
      } catch (keywordError) {
        console.error(`Error processing keyword ${keywordData.keyword}:`, keywordError)
      }
    }

    const stats = { processed, updated, inserted }

    // Update job completion
    if (jobData?.id) {
      await supabaseClient
        .from("cron_jobs")
        .update({
          status: "completed",
          completed_at: new Date().toISOString(),
          result_data: stats,
        })
        .eq("id", jobData.id)
    }

    return new Response(
      JSON.stringify({
        success: true,
        message: "Trending keywords updated successfully",
        stats,
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      },
    )
  } catch (error) {
    console.error("Error updating trending keywords:", error)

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
