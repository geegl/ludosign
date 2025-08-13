"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Loader2, Plus, Eye, Edit, Trash2 } from "lucide-react"

interface Article {
  id: number
  title: string
  slug: string
  excerpt: string
  status: string
  word_count: number
  reading_time: number
  seo_score: number
  published_at: string
  movie_id?: number
}

interface Movie {
  id: number
  tmdb_id: number
  title: string
  overview: string
  release_date: string
  vote_average: number
}

export default function ArticleManagementPage() {
  const [articles, setArticles] = useState<Article[]>([])
  const [movies, setMovies] = useState<Movie[]>([])
  const [loading, setLoading] = useState(true)
  const [generating, setGenerating] = useState(false)
  const [selectedMovie, setSelectedMovie] = useState("")
  const [customPrompt, setCustomPrompt] = useState("")
  const [keywords, setKeywords] = useState("")

  useEffect(() => {
    fetchArticles()
    fetchMovies()
  }, [])

  const fetchArticles = async () => {
    try {
      const response = await fetch("/api/articles")
      if (response.ok) {
        const data = await response.json()
        setArticles(data.articles || [])
      }
    } catch (error) {
      console.error("Failed to fetch articles:", error)
    }
  }

  const fetchMovies = async () => {
    try {
      const response = await fetch("/api/movies/popular")
      if (response.ok) {
        const data = await response.json()
        setMovies(data.results || [])
      }
    } catch (error) {
      console.error("Failed to fetch movies:", error)
    } finally {
      setLoading(false)
    }
  }

  const generateArticle = async () => {
    if (!selectedMovie) return

    setGenerating(true)
    try {
      const response = await fetch("/api/articles/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          movieId: selectedMovie,
          type: "single",
          customPrompt: customPrompt || undefined,
          keywords: keywords
            .split(",")
            .map((k) => k.trim())
            .filter(Boolean),
        }),
      })

      if (response.ok) {
        await fetchArticles()
        setSelectedMovie("")
        setCustomPrompt("")
        setKeywords("")
      }
    } catch (error) {
      console.error("Failed to generate article:", error)
    } finally {
      setGenerating(false)
    }
  }

  const generateBatchArticles = async () => {
    setGenerating(true)
    try {
      const response = await fetch("/api/articles/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "batch" }),
      })

      if (response.ok) {
        await fetchArticles()
      }
    } catch (error) {
      console.error("Failed to generate batch articles:", error)
    } finally {
      setGenerating(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    )
  }

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Article Management</h1>
        <p className="text-gray-600">Generate and manage SEO-optimized movie articles</p>
      </div>

      <Tabs defaultValue="articles" className="space-y-6">
        <TabsList>
          <TabsTrigger value="articles">Articles</TabsTrigger>
          <TabsTrigger value="generate">Generate New</TabsTrigger>
          <TabsTrigger value="batch">Batch Generation</TabsTrigger>
        </TabsList>

        <TabsContent value="articles" className="space-y-4">
          <div className="grid gap-4">
            {articles.map((article) => (
              <Card key={article.id}>
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div>
                      <CardTitle className="text-lg">{article.title}</CardTitle>
                      <CardDescription>{article.excerpt}</CardDescription>
                    </div>
                    <div className="flex gap-2">
                      <Badge variant={article.status === "published" ? "default" : "secondary"}>{article.status}</Badge>
                      <Badge variant="outline">SEO: {article.seo_score}/100</Badge>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center justify-between text-sm text-gray-600">
                    <div className="flex gap-4">
                      <span>{article.word_count} words</span>
                      <span>{article.reading_time} min read</span>
                      <span>{new Date(article.published_at).toLocaleDateString()}</span>
                    </div>
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline">
                        <Eye className="h-4 w-4 mr-1" />
                        View
                      </Button>
                      <Button size="sm" variant="outline">
                        <Edit className="h-4 w-4 mr-1" />
                        Edit
                      </Button>
                      <Button size="sm" variant="outline">
                        <Trash2 className="h-4 w-4 mr-1" />
                        Delete
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="generate" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Generate Single Article</CardTitle>
              <CardDescription>Create a custom article for a specific movie</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="text-sm font-medium mb-2 block">Select Movie</label>
                <Select value={selectedMovie} onValueChange={setSelectedMovie}>
                  <SelectTrigger>
                    <SelectValue placeholder="Choose a movie..." />
                  </SelectTrigger>
                  <SelectContent>
                    {movies.map((movie) => (
                      <SelectItem key={movie.tmdb_id} value={movie.tmdb_id.toString()}>
                        {movie.title} ({movie.release_date?.split("-")[0]})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="text-sm font-medium mb-2 block">Keywords (comma-separated)</label>
                <Input
                  value={keywords}
                  onChange={(e) => setKeywords(e.target.value)}
                  placeholder="movie review, film analysis, cinema..."
                />
              </div>

              <div>
                <label className="text-sm font-medium mb-2 block">Custom Prompt (optional)</label>
                <Textarea
                  value={customPrompt}
                  onChange={(e) => setCustomPrompt(e.target.value)}
                  placeholder="Provide specific instructions for the article generation..."
                  rows={3}
                />
              </div>

              <Button onClick={generateArticle} disabled={!selectedMovie || generating}>
                {generating ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <Plus className="h-4 w-4 mr-2" />
                    Generate Article
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="batch" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Batch Article Generation</CardTitle>
              <CardDescription>Generate multiple articles for trending movies</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <p className="text-sm text-gray-600">
                  This will generate articles for the top 5 trending movies using various templates and SEO keywords.
                  The process may take several minutes.
                </p>
                <Button onClick={generateBatchArticles} disabled={generating}>
                  {generating ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Generating Batch...
                    </>
                  ) : (
                    <>
                      <Plus className="h-4 w-4 mr-2" />
                      Generate Batch Articles
                    </>
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
