import { generateText } from "ai"
import { createOpenAI } from "@ai-sdk/openai"
import type { Movie } from "./tmdb"

export interface ArticleData {
  id: string
  title: string
  content: string
  summary: string
  keywords: string[]
  movieId: number
  createdAt: Date
  slug: string
  seoTitle: string
  metaDescription: string
}

export interface TrendingKeyword {
  keyword: string
  searchVolume: number
  relevance: number
}

// Mock trending keywords - in production, this would come from Google Trends API or similar
const mockTrendingKeywords: TrendingKeyword[] = [
  { keyword: "movie review", searchVolume: 50000, relevance: 0.95 },
  { keyword: "film analysis", searchVolume: 25000, relevance: 0.88 },
  { keyword: "cinema news", searchVolume: 30000, relevance: 0.92 },
  { keyword: "box office", searchVolume: 40000, relevance: 0.9 },
  { keyword: "movie trailer", searchVolume: 60000, relevance: 0.94 },
  { keyword: "film festival", searchVolume: 20000, relevance: 0.85 },
  { keyword: "oscar predictions", searchVolume: 35000, relevance: 0.89 },
  { keyword: "streaming movies", searchVolume: 45000, relevance: 0.93 },
  { keyword: "movie recommendations", searchVolume: 38000, relevance: 0.91 },
  { keyword: "film criticism", searchVolume: 18000, relevance: 0.82 },
  { keyword: "blockbuster movies", searchVolume: 42000, relevance: 0.87 },
  { keyword: "indie films", searchVolume: 22000, relevance: 0.84 },
  { keyword: "movie cast", searchVolume: 33000, relevance: 0.86 },
  { keyword: "director spotlight", searchVolume: 15000, relevance: 0.8 },
  { keyword: "movie soundtrack", searchVolume: 28000, relevance: 0.83 },
]

const openrouter = createOpenAI({
  baseURL: "https://openrouter.ai/api/v1",
  apiKey: process.env.OPENROUTER_API_KEY,
})

export class AIArticleService {
  private model = openrouter("zukijourney/glm-4.5-air:free")

  async getTrendingKeywords(limit = 5): Promise<TrendingKeyword[]> {
    // In production, integrate with Google Trends API or similar service
    return mockTrendingKeywords
      .sort((a, b) => b.searchVolume * b.relevance - a.searchVolume * a.relevance)
      .slice(0, limit)
  }

  private generateSlug(title: string): string {
    return title
      .toLowerCase()
      .replace(/[^\w\s-]/g, "")
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-")
      .trim()
  }

  async generateMovieArticle(movie: Movie, trendingKeywords: TrendingKeyword[]): Promise<ArticleData> {
    const keywordList = trendingKeywords.map((k) => k.keyword).join(", ")

    const prompt = `You are a professional film critic writing for an English movie review website. Write a comprehensive review article.

Movie Details:
Title: ${movie.title}
Plot: ${movie.overview}
Release: ${movie.release_date}
Rating: ${movie.vote_average}/10

SEO Keywords to include naturally: ${keywordList}

Write a 1000-1200 word movie review with:
1. Engaging headline and introduction
2. Plot analysis (no major spoilers)
3. Performance evaluation
4. Technical aspects (cinematography, sound, effects)
5. Themes and cultural impact
6. Final verdict and rating

Use HTML formatting with <h2> and <h3> headings. Write in an engaging, accessible style for movie fans.

Return ONLY valid JSON:
{
  "title": "Compelling title under 60 characters",
  "content": "Full HTML-formatted article content",
  "summary": "Brief summary under 200 characters", 
  "seoTitle": "SEO title under 60 characters",
  "metaDescription": "Meta description under 160 characters"
}`

    try {
      const { text } = await generateText({
        model: this.model,
        prompt,
        temperature: 0.7,
        maxTokens: 2000,
      })

      let aiResponse
      try {
        aiResponse = JSON.parse(text)
      } catch {
        aiResponse = {
          title: `${movie.title} Review: Complete Analysis & Rating`,
          content: `<h2>Movie Overview</h2>\n${text}\n<h2>Final Verdict</h2>\nA comprehensive look at ${movie.title} and its impact on cinema.`,
          summary: `Professional review of ${movie.title}, analyzing plot, performances, and overall cinematic quality.`,
          seoTitle: `${movie.title} Review - ${keywordList.split(", ")[0]}`,
          metaDescription: `${movie.title} movie review: detailed analysis of plot, cast, and production. ${keywordList.split(", ").slice(0, 2).join(", ")}.`,
        }
      }

      const articleId = `article-${movie.id}-${Date.now()}`
      const slug = this.generateSlug(aiResponse.title)

      return {
        id: articleId,
        title: aiResponse.title,
        content: aiResponse.content,
        summary: aiResponse.summary,
        keywords: trendingKeywords.map((k) => k.keyword),
        movieId: movie.id,
        createdAt: new Date(),
        slug,
        seoTitle: aiResponse.seoTitle,
        metaDescription: aiResponse.metaDescription,
      }
    } catch (error) {
      console.error("Error generating article:", error)
      throw new Error("Failed to generate article")
    }
  }

  async generateBatchArticles(movies: Movie[], keywordsPerArticle = 3): Promise<ArticleData[]> {
    const trendingKeywords = await this.getTrendingKeywords(10)
    const articles: ArticleData[] = []

    for (const movie of movies) {
      try {
        // Select different keywords for each article to avoid duplication
        const selectedKeywords = trendingKeywords.sort(() => Math.random() - 0.5).slice(0, keywordsPerArticle)

        const article = await this.generateMovieArticle(movie, selectedKeywords)
        articles.push(article)

        // Add delay to avoid rate limiting
        await new Promise((resolve) => setTimeout(resolve, 1000))
      } catch (error) {
        console.error(`Failed to generate article for movie ${movie.title}:`, error)
        continue
      }
    }

    return articles
  }

  async generateTrendingTopicArticle(topic: string, relatedMovies: Movie[]): Promise<ArticleData> {
    const movieTitles = relatedMovies.map((m) => m.title).join(", ")

    const prompt = `
As a film industry expert, generate a comprehensive article about the trending topic "${topic}".

Related Movies: ${movieTitles}

Generate an 800-1200 word feature article with the following requirements:
1. In-depth analysis of this topic's significance in current cinema
2. Specific analysis incorporating the provided related movies
3. Cover industry trends, audience reception, and market performance
4. Professional yet accessible language for film enthusiasts
5. Strong news value and SEO optimization
6. Include proper HTML structure with headings

Return the article data in JSON format.
`

    try {
      const { text } = await generateText({
        model: this.model,
        prompt,
        temperature: 0.6,
        maxTokens: 2000,
      })

      let aiResponse
      try {
        aiResponse = JSON.parse(text)
      } catch {
        aiResponse = {
          title: `${topic} - Film Industry Deep Dive Analysis`,
          content: `<h2>Industry Analysis</h2>\n${text}\n<h2>Market Impact</h2>\nExploring the significance of ${topic} in modern cinema.`,
          summary: `Comprehensive analysis of ${topic} in the film industry, featuring latest market trends.`,
          seoTitle: `${topic} Film Analysis - Latest Industry Trends`,
          metaDescription: `Deep dive into ${topic}'s impact on the film industry, featuring ${movieTitles.split(", ")[0]} and other major releases.`,
        }
      }

      const articleId = `topic-${Date.now()}`
      const slug = this.generateSlug(aiResponse.title)

      return {
        id: articleId,
        title: aiResponse.title,
        content: aiResponse.content,
        summary: aiResponse.summary,
        keywords: [topic, "film analysis", "industry trends"],
        movieId: 0,
        createdAt: new Date(),
        slug,
        seoTitle: aiResponse.seoTitle,
        metaDescription: aiResponse.metaDescription,
      }
    } catch (error) {
      console.error("Error generating topic article:", error)
      throw new Error("Failed to generate topic article")
    }
  }
}

// Export singleton instance
export const aiArticleService = new AIArticleService()
