// TMDB API configuration and utility functions
const TMDB_BASE_URL = "https://api.themoviedb.org/3"
const TMDB_IMAGE_BASE_URL = "https://image.tmdb.org/t/p"

export interface Movie {
  id: number
  title: string
  overview: string
  poster_path: string | null
  backdrop_path: string | null
  release_date: string
  vote_average: number
  vote_count: number
  genre_ids: number[]
  original_language: string
  popularity: number
  adult?: boolean
  original_title?: string
  video?: boolean
}

export interface TMDBResponse {
  page: number
  results: Movie[]
  total_pages: number
  total_results: number
}

export interface Genre {
  id: number
  name: string
}

class TMDBApi {
  private apiKey: string

  constructor() {
    this.apiKey = process.env.TMDB_API_KEY || ""
    if (!this.apiKey) {
      console.warn("TMDB_API_KEY environment variable is not set. Movie data will not be available.")
    }
  }

  private async fetchFromTMDB(endpoint: string, params: Record<string, string | number> = {}): Promise<any> {
    if (!this.apiKey) {
      throw new Error("TMDB_API_KEY environment variable is required")
    }

    const url = new URL(`${TMDB_BASE_URL}${endpoint}`)
    url.searchParams.append("api_key", this.apiKey)

    // Add additional parameters
    Object.entries(params).forEach(([key, value]) => {
      url.searchParams.append(key, value.toString())
    })

    try {
      const response = await fetch(url.toString(), {
        next: { revalidate: 3600 }, // Cache for 1 hour
      })

      if (!response.ok) {
        throw new Error(`TMDB API error: ${response.status} - ${response.statusText}`)
      }

      return await response.json()
    } catch (error) {
      console.error("TMDB API fetch error:", error)
      throw error
    }
  }

  // Get now playing movies
  async getNowPlayingMovies(page = 1): Promise<TMDBResponse> {
    return this.fetchFromTMDB("/movie/now_playing", { page })
  }

  // Get popular movies
  async getPopularMovies(page = 1): Promise<TMDBResponse> {
    return this.fetchFromTMDB("/movie/popular", { page })
  }

  // Get upcoming movies
  async getUpcomingMovies(page = 1): Promise<TMDBResponse> {
    return this.fetchFromTMDB("/movie/upcoming", { page })
  }

  // Get movie details
  async getMovieDetails(movieId: number): Promise<Movie> {
    return this.fetchFromTMDB(`/movie/${movieId}`)
  }

  // Get movie genres
  async getGenres(): Promise<{ genres: Genre[] }> {
    return this.fetchFromTMDB("/genre/movie/list")
  }

  // Search movies
  async searchMovies(query: string, page = 1): Promise<TMDBResponse> {
    return this.fetchFromTMDB("/search/movie", { query, page })
  }
}

// Utility functions for image URLs
export function getImageUrl(path: string | null, size = "w500"): string {
  if (!path) return "/abstract-movie-poster.png"
  return `${TMDB_IMAGE_BASE_URL}/${size}${path}`
}

export function getBackdropUrl(path: string | null, size = "w1280"): string {
  if (!path) return "/movie-backdrop.png"
  return `${TMDB_IMAGE_BASE_URL}/${size}${path}`
}

// Export singleton instance
export const tmdbApi = new TMDBApi()
