import { createClient } from "@supabase/supabase-js"
import { cache } from "react"
import type { Article, TrendingKeyword, CronJob } from "./types"

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!

// Server-side client with service role key for admin operations
export const createServerClient = cache(() => {
  return createClient(supabaseUrl, supabaseServiceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  })
})

// Database service functions
export class DatabaseService {
  private supabase = createServerClient()

  // Movie operations
  async saveMovies(movies: any[]) {
    const { data, error } = await this.supabase.from("movies").upsert(movies, { onConflict: "tmdb_id" }).select()

    if (error) throw error
    return data
  }

  async getMovies(limit = 20, offset = 0) {
    const { data, error } = await this.supabase
      .from("movies")
      .select("*")
      .order("popularity", { ascending: false })
      .range(offset, offset + limit - 1)

    if (error) throw error
    return data
  }

  async getMovieByTmdbId(tmdbId: number) {
    const { data, error } = await this.supabase.from("movies").select("*").eq("tmdb_id", tmdbId).single()

    if (error) throw error
    return data
  }

  // Article operations
  async saveArticle(article: Partial<Article>) {
    const { data, error } = await this.supabase.from("articles").insert(article).select().single()

    if (error) throw error
    return data
  }

  async getArticles(limit = 20, offset = 0) {
    const { data, error } = await this.supabase
      .from("articles")
      .select("*")
      .eq("status", "published")
      .order("published_at", { ascending: false })
      .range(offset, offset + limit - 1)

    if (error) throw error
    return data
  }

  async getArticleBySlug(slug: string) {
    const { data, error } = await this.supabase
      .from("articles")
      .select("*")
      .eq("slug", slug)
      .eq("status", "published")
      .single()

    if (error) throw error
    return data
  }

  // Trending keywords operations
  async saveTrendingKeywords(keywords: Partial<TrendingKeyword>[]) {
    const { data, error } = await this.supabase
      .from("trending_keywords")
      .upsert(keywords, { onConflict: "keyword" })
      .select()

    if (error) throw error
    return data
  }

  async getTrendingKeywords(limit = 50) {
    const { data, error } = await this.supabase
      .from("trending_keywords")
      .select("*")
      .order("trend_score", { ascending: false })
      .limit(limit)

    if (error) throw error
    return data
  }

  // Cron job operations
  async createCronJob(jobData: Partial<CronJob>) {
    const { data, error } = await this.supabase.from("cron_jobs").insert(jobData).select().single()

    if (error) throw error
    return data
  }

  async updateCronJob(id: number, updates: Partial<CronJob>) {
    const { data, error } = await this.supabase.from("cron_jobs").update(updates).eq("id", id).select().single()

    if (error) throw error
    return data
  }
}
