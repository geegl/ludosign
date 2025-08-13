import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"
import { Deno } from "https://deno.land/std@0.168.0/node/global.ts"

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
}

interface Movie {
  id: number
  tmdb_id: number
  title: string
  overview: string
  release_date: string
  vote_average: number
  genre_ids: number[]
  category: string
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

    const openrouterApiKey = Deno.env.get("OPENROUTER_API_KEY")
    if (!openrouterApiKey) {
      throw new Error("OPENROUTER_API_KEY not found")
    }

    // Get trending keywords
    const { data: keywords } = await supabaseClient
      .from("trending_keywords")
      .select("keyword, search_volume")
      .order("search_volume", { ascending: false })
      .limit(20)

    // Get movies that don't have articles yet
    const { data: movies } = await supabaseClient
      .from("movies")
      .select("*")
      .not("id", "in", `(SELECT movie_id FROM articles WHERE movie_id IS NOT NULL)`)
      .order("popularity", { ascending: false })
      .limit(10)

    if (!movies || movies.length === 0) {
      return new Response(JSON.stringify({ success: true, message: "No new movies to process" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      })
    }

    let articlesGenerated = 0

    for (const movie of movies) {
      try {
        // Select relevant keywords for this movie
        const movieKeywords =
          keywords
            ?.slice(0, 3)
            .map((k) => k.keyword)
            .join(", ") || "movie review, cinema, entertainment"

        // Generate article using OpenRouter GLM-4.5-Air
        const prompt = `Write a comprehensive movie review article about "${movie.title}" for SEO optimization.

Movie Details:
- Title: ${movie.title}
- Overview: ${movie.overview}
- Release Date: ${movie.release_date}
- Rating: ${movie.vote_average}/10
- Category: ${movie.category}

Target Keywords: ${movieKeywords}

Requirements:
1. Write in engaging, professional tone
2. Include SEO-optimized title and meta description
3. Structure with clear headings (H2, H3)
4. Include plot analysis, performance review, and recommendation
5. Target 800-1200 words
6. Natural keyword integration
7. Include call-to-action for movie discovery

Format as JSON with:
{
  "title": "SEO-optimized title",
  "meta_title": "Meta title (60 chars max)",
  "meta_description": "Meta description (160 chars max)",
  "content": "Full article content in HTML",
  "excerpt": "Brief excerpt (150 words)",
  "keywords": ["keyword1", "keyword2", "keyword3"],
  "reading_time": estimated_minutes,
  "word_count": word_count
}`

        const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${openrouterApiKey}`,
            "Content-Type": "application/json",
            "HTTP-Referer": "https://ludosign.com",
            "X-Title": "Ludosign Movie Reviews",
          },
          body: JSON.stringify({
            model: "zukijourney/glm-4.5-air:free",
            messages: [
              {
                role: "system",
                content:
                  "You are a professional movie critic and SEO content writer. Create engaging, informative movie reviews optimized for search engines.",
              },
              {
                role: "user",
                content: prompt,
              },
            ],
            temperature: 0.7,
            max_tokens: 2000,
          }),
        })

        if (!response.ok) {
          console.error(`OpenRouter API error: ${response.status}`)
          continue
        }

        const aiResponse = await response.json()
        const content = aiResponse.choices[0]?.message?.content

        if (!content) {
          console.error("No content generated for movie:", movie.title)
          continue
        }

        // Parse the JSON response
        let articleData
        try {
          articleData = JSON.parse(content)
        } catch (parseError) {
          console.error("Failed to parse AI response for movie:", movie.title)
          continue
        }

        // Generate slug
        const slug = movie.title
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-+|-+$/g, "")

        // Insert article into database
        const { error: insertError } = await supabaseClient.from("articles").insert({
          title: articleData.title,
          slug: slug,
          content: articleData.content,
          excerpt: articleData.excerpt,
          meta_title: articleData.meta_title,
          meta_description: articleData.meta_description,
          keywords: articleData.keywords,
          reading_time: articleData.reading_time || 5,
          word_count: articleData.word_count || 800,
          movie_id: movie.id,
          status: "published",
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })

        if (insertError) {
          console.error("Error inserting article:", insertError)
          continue
        }

        articlesGenerated++
        console.log(`Generated article for: ${movie.title}`)

        // Small delay to avoid rate limiting
        await new Promise((resolve) => setTimeout(resolve, 1000))
      } catch (movieError) {
        console.error(`Error processing movie ${movie.title}:`, movieError)
        continue
      }
    }

    // Log the generation operation
    await supabaseClient.from("cron_jobs").insert({
      job_name: "article_generation",
      status: "completed",
      message: `Generated ${articlesGenerated} articles`,
      executed_at: new Date().toISOString(),
    })

    return new Response(
      JSON.stringify({
        success: true,
        message: `Successfully generated ${articlesGenerated} articles`,
        generated: articlesGenerated,
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      },
    )
  } catch (error) {
    console.error("Error in generate-articles:", error)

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
