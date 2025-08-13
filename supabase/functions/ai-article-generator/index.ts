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
  popularity: number
  poster_path: string | null
  backdrop_path: string | null
}

interface ArticleTemplate {
  type: string
  title_template: string
  structure: string[]
  target_length: number
  seo_focus: string
}

interface SEOMetrics {
  keyword_density: number
  readability_score: number
  title_length: number
  meta_description_length: number
  heading_structure: boolean
  internal_links: number
  word_count: number
}

const articleTemplates: ArticleTemplate[] = [
  {
    type: "comprehensive_review",
    title_template: "{movie_title} Review: {hook_phrase} | Ludosign",
    structure: [
      "introduction_with_hook",
      "plot_summary_spoiler_free",
      "performance_analysis",
      "technical_aspects",
      "themes_and_messages",
      "comparison_to_similar_films",
      "audience_recommendation",
      "conclusion_with_rating",
    ],
    target_length: 1200,
    seo_focus: "movie review, film analysis",
  },
  {
    type: "quick_verdict",
    title_template: "{movie_title}: Worth Watching? Quick Movie Review | Ludosign",
    structure: ["quick_summary", "what_works", "what_doesnt_work", "bottom_line_recommendation"],
    target_length: 600,
    seo_focus: "movie recommendation, worth watching",
  },
  {
    type: "deep_dive_analysis",
    title_template: "{movie_title} Explained: Hidden Meanings & Analysis | Ludosign",
    structure: [
      "surface_level_summary",
      "deeper_themes_analysis",
      "symbolism_and_metaphors",
      "director_vision",
      "cultural_context",
      "lasting_impact",
    ],
    target_length: 1500,
    seo_focus: "movie analysis, film meaning, explained",
  },
]

function calculateSEOScore(content: string, title: string, metaDescription: string, keywords: string[]): number {
  let score = 0
  const wordCount = content.split(/\s+/).length

  // Word count scoring (800-1500 words is optimal)
  if (wordCount >= 800 && wordCount <= 1500) score += 20
  else if (wordCount >= 600) score += 15
  else if (wordCount >= 400) score += 10

  // Title length scoring (50-60 characters is optimal)
  if (title.length >= 50 && title.length <= 60) score += 15
  else if (title.length >= 40 && title.length <= 70) score += 10

  // Meta description length scoring (150-160 characters is optimal)
  if (metaDescription.length >= 150 && metaDescription.length <= 160) score += 15
  else if (metaDescription.length >= 120 && metaDescription.length <= 170) score += 10

  // Keyword density scoring
  const keywordMentions = keywords.reduce((count, keyword) => {
    const regex = new RegExp(keyword.toLowerCase(), "gi")
    return count + (content.toLowerCase().match(regex) || []).length
  }, 0)
  const keywordDensity = (keywordMentions / wordCount) * 100
  if (keywordDensity >= 1 && keywordDensity <= 3) score += 20
  else if (keywordDensity >= 0.5 && keywordDensity <= 4) score += 15

  // Heading structure scoring
  const h2Count = (content.match(/<h2>/gi) || []).length
  const h3Count = (content.match(/<h3>/gi) || []).length
  if (h2Count >= 3 && h2Count <= 8) score += 15
  if (h3Count >= 2) score += 10

  // Readability scoring (simple sentence structure check)
  const sentences = content.split(/[.!?]+/).length
  const avgWordsPerSentence = wordCount / sentences
  if (avgWordsPerSentence >= 15 && avgWordsPerSentence <= 25) score += 15

  return Math.min(score, 100)
}

function generateSlug(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "")
    .substring(0, 100)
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

    // Start job tracking
    const { data: jobData } = await supabaseClient
      .from("cron_jobs")
      .insert({
        job_name: "ai_article_generation",
        job_type: "content_generation",
        status: "running",
        started_at: new Date().toISOString(),
      })
      .select()
      .single()

    // Get trending keywords for SEO optimization
    const { data: keywords } = await supabaseClient
      .from("trending_keywords")
      .select("keyword, search_volume, category")
      .order("search_volume", { ascending: false })
      .limit(30)

    // Get movies without articles, prioritizing by popularity and recency
    const { data: movies } = await supabaseClient
      .from("movies")
      .select("*")
      .not("id", "in", `(SELECT movie_id FROM articles WHERE movie_id IS NOT NULL)`)
      .order("popularity", { ascending: false })
      .order("release_date", { ascending: false })
      .limit(10)

    if (!movies || movies.length === 0) {
      return new Response(
        JSON.stringify({
          success: true,
          message: "No new movies to process",
          generated: 0,
        }),
        {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      )
    }

    let articlesGenerated = 0
    const generationStats = {
      total_processed: 0,
      successful: 0,
      failed: 0,
      avg_seo_score: 0,
      templates_used: {} as Record<string, number>,
    }

    for (const movie of movies) {
      try {
        generationStats.total_processed++

        // Select relevant keywords for this movie
        const movieKeywords =
          keywords
            ?.filter(
              (k) =>
                k.category === "reviews" ||
                k.category === "recommendations" ||
                k.keyword.toLowerCase().includes("movie"),
            )
            .slice(0, 5)
            .map((k) => k.keyword) || []

        // Add movie-specific keywords
        movieKeywords.push(`${movie.title} review`, `${movie.title} movie`, movie.title)

        // Select article template based on movie characteristics
        let selectedTemplate = articleTemplates[0] // default to comprehensive review

        if (movie.vote_average > 8.0) {
          selectedTemplate = articleTemplates[2] // deep dive for highly rated films
        } else if (movie.popularity < 20) {
          selectedTemplate = articleTemplates[1] // quick verdict for less popular films
        }

        generationStats.templates_used[selectedTemplate.type] =
          (generationStats.templates_used[selectedTemplate.type] || 0) + 1

        // Generate hook phrases based on movie data
        const hookPhrases = [
          "A Must-Watch Cinematic Experience",
          "Breaking Down the Latest Blockbuster",
          "What Critics Don't Want You to Know",
          "The Ultimate Movie Night Choice",
          "Beyond the Hype - Our Honest Take",
        ]
        const randomHook = hookPhrases[Math.floor(Math.random() * hookPhrases.length)]

        // Create enhanced prompt for GLM-4.5-Air
        const systemPrompt = `You are a professional movie critic and SEO content specialist writing for Ludosign, a premium movie discovery platform. Your mission is to create engaging, informative, and SEO-optimized movie reviews that help readers make informed viewing decisions.

Writing Style Guidelines:
- Authoritative yet conversational tone
- Avoid spoilers in plot summaries
- Include specific examples and details
- Balance critical analysis with entertainment value
- Use active voice and varied sentence structure
- Include emotional hooks and relatable observations

SEO Requirements:
- Natural keyword integration (avoid keyword stuffing)
- Use semantic keywords and related terms
- Include compelling subheadings (H2, H3)
- Write for both search engines and human readers
- Target featured snippet optimization`

        const userPrompt = `Create a ${selectedTemplate.type} article about "${movie.title}" following this structure: ${selectedTemplate.structure.join(" → ")}.

Movie Information:
- Title: ${movie.title}
- Overview: ${movie.overview}
- Release Date: ${movie.release_date}
- TMDB Rating: ${movie.vote_average}/10
- Popularity Score: ${movie.popularity}
- Category: ${movie.category}

Target Keywords: ${movieKeywords.join(", ")}
Target Length: ${selectedTemplate.target_length} words
SEO Focus: ${selectedTemplate.seo_focus}

Article Requirements:
1. Compelling title using template: "${selectedTemplate.title_template.replace("{movie_title}", movie.title).replace("{hook_phrase}", randomHook)}"
2. Meta description (150-160 characters) that includes primary keyword
3. Structured content with H2 and H3 headings
4. Natural keyword integration throughout
5. Call-to-action encouraging movie discovery
6. Reading time estimation
7. Related movie suggestions

Output Format (JSON):
{
  "title": "SEO-optimized article title",
  "meta_title": "Meta title for search results (50-60 chars)",
  "meta_description": "Compelling meta description (150-160 chars)",
  "content": "Full HTML article content with proper heading structure",
  "excerpt": "Engaging excerpt for article previews (150-200 words)",
  "keywords": ["primary keyword", "secondary keyword", "long-tail keyword"],
  "reading_time": estimated_minutes_to_read,
  "word_count": actual_word_count,
  "featured_image_alt": "Alt text for featured image",
  "related_topics": ["topic1", "topic2", "topic3"]
}`

        // Generate article using OpenRouter GLM-4.5-Air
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
              { role: "system", content: systemPrompt },
              { role: "user", content: userPrompt },
            ],
            temperature: 0.7,
            max_tokens: 3000,
            top_p: 0.9,
          }),
        })

        if (!response.ok) {
          console.error(`OpenRouter API error for ${movie.title}: ${response.status}`)
          generationStats.failed++
          continue
        }

        const aiResponse = await response.json()
        const content = aiResponse.choices[0]?.message?.content

        if (!content) {
          console.error("No content generated for movie:", movie.title)
          generationStats.failed++
          continue
        }

        // Parse AI response
        let articleData
        try {
          // Clean the response to extract JSON
          const jsonMatch = content.match(/\{[\s\S]*\}/)
          if (jsonMatch) {
            articleData = JSON.parse(jsonMatch[0])
          } else {
            throw new Error("No JSON found in response")
          }
        } catch (parseError) {
          console.error("Failed to parse AI response for movie:", movie.title, parseError)
          generationStats.failed++
          continue
        }

        // Calculate SEO score
        const seoScore = calculateSEOScore(
          articleData.content,
          articleData.title,
          articleData.meta_description,
          articleData.keywords,
        )

        // Generate unique slug
        const baseSlug = generateSlug(articleData.title)
        let slug = baseSlug
        let slugCounter = 1

        // Ensure slug uniqueness
        while (true) {
          const { data: existingArticle } = await supabaseClient.from("articles").select("id").eq("slug", slug).single()

          if (!existingArticle) break
          slug = `${baseSlug}-${slugCounter}`
          slugCounter++
        }

        // Insert article into database
        const { error: insertError } = await supabaseClient.from("articles").insert({
          title: articleData.title,
          slug: slug,
          content: articleData.content,
          excerpt: articleData.excerpt,
          meta_title: articleData.meta_title,
          meta_description: articleData.meta_description,
          keywords: articleData.keywords,
          reading_time: articleData.reading_time || Math.ceil(articleData.word_count / 200),
          word_count: articleData.word_count || articleData.content.split(/\s+/).length,
          movie_id: movie.id,
          featured_image: movie.backdrop_path ? `https://image.tmdb.org/t/p/w1280${movie.backdrop_path}` : null,
          seo_score: seoScore,
          status: "published",
          published_at: new Date().toISOString(),
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })

        if (insertError) {
          console.error("Error inserting article:", insertError)
          generationStats.failed++
          continue
        }

        articlesGenerated++
        generationStats.successful++
        generationStats.avg_seo_score += seoScore

        console.log(`Generated article for: ${movie.title} (SEO Score: ${seoScore})`)

        // Rate limiting delay
        await new Promise((resolve) => setTimeout(resolve, 2000))
      } catch (movieError) {
        console.error(`Error processing movie ${movie.title}:`, movieError)
        generationStats.failed++
        continue
      }
    }

    // Calculate final statistics
    if (generationStats.successful > 0) {
      generationStats.avg_seo_score = Math.round(generationStats.avg_seo_score / generationStats.successful)
    }

    // Update job completion
    if (jobData?.id) {
      await supabaseClient
        .from("cron_jobs")
        .update({
          status: "completed",
          completed_at: new Date().toISOString(),
          result_data: generationStats,
        })
        .eq("id", jobData.id)
    }

    return new Response(
      JSON.stringify({
        success: true,
        message: `Successfully generated ${articlesGenerated} articles`,
        stats: generationStats,
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      },
    )
  } catch (error) {
    console.error("Error in AI article generator:", error)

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
