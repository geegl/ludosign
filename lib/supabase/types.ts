// Database types for Supabase integration
export interface Movie {
  id: number
  tmdb_id: number
  title: string
  original_title?: string
  overview?: string
  release_date?: string
  poster_path?: string
  backdrop_path?: string
  vote_average?: number
  vote_count?: number
  popularity?: number
  genre_ids?: number[]
  adult?: boolean
  original_language?: string
  video?: boolean
  created_at?: string
  updated_at?: string
}

export interface Article {
  id: number
  slug: string
  title: string
  content: string
  excerpt?: string
  movie_id?: number
  keywords?: string[]
  meta_title?: string
  meta_description?: string
  featured_image?: string
  status?: string
  seo_score?: number
  word_count?: number
  reading_time?: number
  published_at?: string
  created_at?: string
  updated_at?: string
}

export interface TrendingKeyword {
  id: number
  keyword: string
  search_volume?: number
  trend_score?: number
  category?: string
  source?: string
  created_at?: string
  updated_at?: string
}

export interface CronJob {
  id: number
  job_name: string
  job_type: string
  status?: string
  started_at?: string
  completed_at?: string
  error_message?: string
  result_data?: any
  created_at?: string
}
