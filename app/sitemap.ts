import type { MetadataRoute } from "next"
import { movieService, movieCategories } from "@/lib/movie-service"

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = "https://movie-news-site.vercel.app"

  // Static pages
  const staticPages = [
    {
      url: baseUrl,
      lastModified: new Date(),
      changeFrequency: "daily" as const,
      priority: 1,
    },
    {
      url: `${baseUrl}/admin`,
      lastModified: new Date(),
      changeFrequency: "weekly" as const,
      priority: 0.5,
    },
  ]

  // Category pages
  const categoryPages = movieCategories.map((category) => ({
    url: `${baseUrl}/movies/category/${category.id}`,
    lastModified: new Date(),
    changeFrequency: "daily" as const,
    priority: 0.8,
  }))

  // Movie pages - get trending movies for sitemap
  let moviePages: MetadataRoute.Sitemap = []
  try {
    const trendingMovies = await movieService.getTrendingMovies(50)
    moviePages = trendingMovies.map((movie) => ({
      url: `${baseUrl}/movies/${movie.id}`,
      lastModified: new Date(),
      changeFrequency: "weekly" as const,
      priority: 0.7,
    }))
  } catch (error) {
    console.error("Error generating movie sitemap:", error)
  }

  // Article pages - mock for now, in production would fetch from database
  const articlePages = [
    {
      url: `${baseUrl}/articles/avatar-way-of-water-review`,
      lastModified: new Date("2024-01-15"),
      changeFrequency: "monthly" as const,
      priority: 0.6,
    },
  ]

  return [...staticPages, ...categoryPages, ...moviePages, ...articlePages]
}
