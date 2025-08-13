// Enhanced movie data service with caching and error handling
import { type Movie, type TMDBResponse, tmdbApi } from "./tmdb"

export interface MovieCategory {
  id: string
  name: string
  description: string
  fetchFunction: (page?: number) => Promise<TMDBResponse>
}

export const movieCategories: MovieCategory[] = [
  {
    id: "now-playing",
    name: "Now Playing",
    description: "Latest movies currently playing in theaters",
    fetchFunction: (page) => tmdbApi.getNowPlayingMovies(page),
  },
  {
    id: "popular",
    name: "Popular Movies",
    description: "Most popular movies trending right now",
    fetchFunction: (page) => tmdbApi.getPopularMovies(page),
  },
  {
    id: "upcoming",
    name: "Coming Soon",
    description: "Upcoming movie releases and previews",
    fetchFunction: (page) => tmdbApi.getUpcomingMovies(page),
  },
]

export class MovieService {
  private cache = new Map<string, { data: any; timestamp: number }>()
  private readonly CACHE_DURATION = 30 * 60 * 1000 // 30 minutes

  private getCacheKey(category: string, page: number): string {
    return `${category}-${page}`
  }

  private isValidCache(timestamp: number): boolean {
    return Date.now() - timestamp < this.CACHE_DURATION
  }

  async getMoviesByCategory(categoryId: string, page = 1, useCache = true): Promise<TMDBResponse> {
    const cacheKey = this.getCacheKey(categoryId, page)

    // Check cache first
    if (useCache && this.cache.has(cacheKey)) {
      const cached = this.cache.get(cacheKey)!
      if (this.isValidCache(cached.timestamp)) {
        return cached.data
      }
    }

    // Find category
    const category = movieCategories.find((cat) => cat.id === categoryId)
    if (!category) {
      throw new Error(`Unknown category: ${categoryId}`)
    }

    try {
      // Fetch fresh data
      const data = await category.fetchFunction(page)

      // Cache the result
      if (useCache) {
        this.cache.set(cacheKey, {
          data,
          timestamp: Date.now(),
        })
      }

      return data
    } catch (error) {
      console.error(`Error fetching ${categoryId} movies:`, error)
      throw error
    }
  }

  async getMovieDetails(movieId: number, useCache = true): Promise<Movie> {
    const cacheKey = `movie-${movieId}`

    // Check cache first
    if (useCache && this.cache.has(cacheKey)) {
      const cached = this.cache.get(cacheKey)!
      if (this.isValidCache(cached.timestamp)) {
        return cached.data
      }
    }

    try {
      const movie = await tmdbApi.getMovieDetails(movieId)

      // Cache the result
      if (useCache) {
        this.cache.set(cacheKey, {
          data: movie,
          timestamp: Date.now(),
        })
      }

      return movie
    } catch (error) {
      console.error(`Error fetching movie ${movieId}:`, error)
      throw error
    }
  }

  async searchMovies(query: string, page = 1): Promise<TMDBResponse> {
    if (!query.trim()) {
      throw new Error("Search query cannot be empty")
    }

    try {
      return await tmdbApi.searchMovies(query, page)
    } catch (error) {
      console.error(`Error searching movies with query "${query}":`, error)
      throw error
    }
  }

  // Get trending movies for SEO content generation
  async getTrendingMovies(limit = 20): Promise<Movie[]> {
    try {
      const [nowPlaying, popular] = await Promise.all([
        this.getMoviesByCategory("now-playing", 1),
        this.getMoviesByCategory("popular", 1),
      ])

      // Combine and deduplicate movies
      const allMovies = [...nowPlaying.results, ...popular.results]
      const uniqueMovies = allMovies.filter((movie, index, self) => self.findIndex((m) => m.id === movie.id) === index)

      // Sort by popularity and return top movies
      return uniqueMovies.sort((a, b) => b.popularity - a.popularity).slice(0, limit)
    } catch (error) {
      console.error("Error fetching trending movies:", error)
      throw error
    }
  }

  // Clear cache manually
  clearCache(): void {
    this.cache.clear()
  }

  // Get cache statistics
  getCacheStats(): { size: number; keys: string[] } {
    return {
      size: this.cache.size,
      keys: Array.from(this.cache.keys()),
    }
  }
}

// Export singleton instance
export const movieService = new MovieService()
