import { DatabaseService } from "@/lib/supabase/server"
import { generateText } from "ai"
import { openai } from "@ai-sdk/openai"

export interface ArticleTemplate {
  id: string
  name: string
  type: "review" | "news" | "analysis" | "listicle" | "interview"
  prompt: string
  targetWordCount: number
  seoFocus: string[]
}

export class ArticlePipeline {
  private db = new DatabaseService()
  private model = openai("gpt-4o")

  private templates: ArticleTemplate[] = [
    {
      id: "movie-review",
      name: "Movie Review",
      type: "review",
      prompt: `Write a comprehensive movie review that covers plot analysis, character development, cinematography, soundtrack, and overall impact. Include both strengths and weaknesses.`,
      targetWordCount: 1200,
      seoFocus: ["movie review", "film analysis", "rating"],
    },
    {
      id: "box-office-analysis",
      name: "Box Office Analysis",
      type: "analysis",
      prompt: `Analyze the box office performance, market trends, and commercial success factors. Compare with similar films and industry benchmarks.`,
      targetWordCount: 800,
      seoFocus: ["box office", "movie earnings", "film success"],
    },
    {
      id: "top-movies-list",
      name: "Top Movies List",
      type: "listicle",
      prompt: `Create an engaging listicle ranking movies with detailed explanations for each entry. Include what makes each film special and worth watching.`,
      targetWordCount: 1000,
      seoFocus: ["best movies", "movie recommendations", "top films"],
    },
    {
      id: "behind-scenes",
      name: "Behind the Scenes",
      type: "news",
      prompt: `Explore the production process, interesting facts, challenges faced during filming, and insights from cast and crew.`,
      targetWordCount: 900,
      seoFocus: ["behind the scenes", "movie production", "film making"],
    },
  ]

  async generateArticleWithTemplate(
    templateId: string,
    movieData: any,
    keywords: string[],
    customPrompt?: string,
  ): Promise<any> {
    const template = this.templates.find((t) => t.id === templateId)
    if (!template) {
      throw new Error(`Template ${templateId} not found`)
    }

    const combinedKeywords = [...template.seoFocus, ...keywords].slice(0, 8)
    const keywordString = combinedKeywords.join(", ")

    const fullPrompt = `
${customPrompt || template.prompt}

Movie Details:
- Title: ${movieData.title}
- Overview: ${movieData.overview}
- Release Date: ${movieData.release_date}
- Rating: ${movieData.vote_average}/10
- Popularity: ${movieData.popularity}

SEO Requirements:
- Target keywords: ${keywordString}
- Word count: ${template.targetWordCount} words
- Article type: ${template.type}
- Include proper HTML structure with H2 and H3 headings
- Meta title should be under 60 characters
- Meta description should be under 160 characters

Return JSON with:
{
  "title": "Engaging title (max 60 chars)",
  "content": "Full HTML article with proper headings",
  "excerpt": "Brief summary (max 200 chars)",
  "meta_title": "SEO title (max 60 chars)",
  "meta_description": "SEO description (max 160 chars)",
  "keywords": ["keyword1", "keyword2", ...],
  "word_count": estimated_word_count,
  "template_used": "${templateId}"
}
`

    const { text } = await generateText({
      model: this.model,
      prompt: fullPrompt,
      maxTokens: 3000,
      temperature: 0.7,
    })

    try {
      const articleData = JSON.parse(text)

      // Calculate reading time (average 200 words per minute)
      const readingTime = Math.ceil((articleData.word_count || 800) / 200)

      // Generate slug
      const slug = this.generateSlug(articleData.title)

      return {
        ...articleData,
        slug,
        reading_time: readingTime,
        template_id: templateId,
        seo_score: this.calculateSEOScore(articleData, combinedKeywords),
      }
    } catch (error) {
      console.error("Failed to parse AI response:", error)
      throw new Error("Invalid AI response format")
    }
  }

  private generateSlug(title: string): string {
    return title
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, "")
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-")
      .trim("-")
  }

  private calculateSEOScore(articleData: any, keywords: string[]): number {
    let score = 60 // Base score

    // Title optimization
    if (articleData.title && articleData.title.length <= 60) score += 10
    if (articleData.meta_title && articleData.meta_title.length <= 60) score += 5

    // Meta description
    if (articleData.meta_description && articleData.meta_description.length <= 160) score += 10

    // Keyword presence
    const content = (articleData.content || "").toLowerCase()
    const keywordMatches = keywords.filter((keyword) => content.includes(keyword.toLowerCase())).length
    score += Math.min(keywordMatches * 2, 10)

    // Content structure (check for headings)
    if (content.includes("<h2>")) score += 5
    if (content.includes("<h3>")) score += 3

    return Math.min(score, 100)
  }

  async processArticleBatch(movies: any[], articlesPerMovie = 1): Promise<any[]> {
    const results = []
    const templates = this.templates.slice(0, articlesPerMovie)

    for (const movie of movies) {
      for (const template of templates) {
        try {
          // Get trending keywords for this movie
          const trendingKeywords = await this.db.getTrendingKeywords(5)
          const keywords = trendingKeywords.map((k) => k.keyword)

          const articleData = await this.generateArticleWithTemplate(template.id, movie, keywords)

          // Save to database
          const savedArticle = await this.db.saveArticle({
            slug: articleData.slug,
            title: articleData.title,
            content: articleData.content,
            excerpt: articleData.excerpt,
            movie_id: movie.tmdb_id,
            keywords: articleData.keywords,
            meta_title: articleData.meta_title,
            meta_description: articleData.meta_description,
            featured_image: movie.backdrop_path ? `https://image.tmdb.org/t/p/w1280${movie.backdrop_path}` : null,
            word_count: articleData.word_count,
            reading_time: articleData.reading_time,
            seo_score: articleData.seo_score,
          })

          results.push(savedArticle)

          // Rate limiting delay
          await new Promise((resolve) => setTimeout(resolve, 2000))
        } catch (error) {
          console.error(`Failed to generate article for ${movie.title}:`, error)
        }
      }
    }

    return results
  }

  getAvailableTemplates(): ArticleTemplate[] {
    return this.templates
  }

  async generateCustomArticle(movieData: any, customPrompt: string, keywords: string[]): Promise<any> {
    return this.generateArticleWithTemplate(
      "movie-review", // Use review template as base
      movieData,
      keywords,
      customPrompt,
    )
  }
}

export const articlePipeline = new ArticlePipeline()
