import { type NextRequest, NextResponse } from "next/server"
import { aiArticleService } from "@/lib/ai-article-service"
import { movieService } from "@/lib/movie-service"

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { movieId, type = "single" } = body

    if (type === "single" && movieId) {
      // Generate article for specific movie
      const movie = await movieService.getMovieDetails(movieId)
      const trendingKeywords = await aiArticleService.getTrendingKeywords(3)
      const article = await aiArticleService.generateMovieArticle(movie, trendingKeywords)

      return NextResponse.json({ success: true, article })
    } else if (type === "batch") {
      // Generate articles for trending movies
      const trendingMovies = await movieService.getTrendingMovies(5)
      const articles = await aiArticleService.generateBatchArticles(trendingMovies, 3)

      return NextResponse.json({ success: true, articles, count: articles.length })
    } else {
      return NextResponse.json({ error: "Invalid request parameters" }, { status: 400 })
    }
  } catch (error) {
    console.error("Error generating articles:", error)
    return NextResponse.json({ error: "Failed to generate articles" }, { status: 500 })
  }
}
