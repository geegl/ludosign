"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Loader2, Sparkles, FileText, TrendingUp } from "lucide-react"
import type { ArticleData } from "@/lib/ai-article-service"

export function ArticleGenerator() {
  const [isGenerating, setIsGenerating] = useState(false)
  const [articles, setArticles] = useState<ArticleData[]>([])
  const [keywords, setKeywords] = useState<string[]>([])

  const generateBatchArticles = async () => {
    setIsGenerating(true)
    try {
      const response = await fetch("/api/articles/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "batch" }),
      })

      const data = await response.json()
      if (data.success) {
        setArticles(data.articles)
      }
    } catch (error) {
      console.error("Error generating articles:", error)
    } finally {
      setIsGenerating(false)
    }
  }

  const fetchTrendingKeywords = async () => {
    try {
      const response = await fetch("/api/articles/trending-keywords")
      const data = await response.json()
      setKeywords(data.keywords.map((k: any) => k.keyword))
    } catch (error) {
      console.error("Error fetching keywords:", error)
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="w-5 h-5" />
            AI文章生成器
          </CardTitle>
          <CardDescription>基于热门电影和热搜关键词生成SEO优化的影评文章</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-2">
            <Button onClick={generateBatchArticles} disabled={isGenerating} className="flex items-center gap-2">
              {isGenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileText className="w-4 h-4" />}
              {isGenerating ? "生成中..." : "批量生成文章"}
            </Button>
            <Button
              variant="outline"
              onClick={fetchTrendingKeywords}
              className="flex items-center gap-2 bg-transparent"
            >
              <TrendingUp className="w-4 h-4" />
              获取热搜关键词
            </Button>
          </div>

          {keywords.length > 0 && (
            <div>
              <h4 className="text-sm font-medium mb-2">当前热搜关键词：</h4>
              <div className="flex flex-wrap gap-2">
                {keywords.map((keyword) => (
                  <Badge key={keyword} variant="secondary">
                    {keyword}
                  </Badge>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {articles.length > 0 && (
        <div className="space-y-4">
          <h3 className="text-lg font-semibold">生成的文章 ({articles.length}篇)</h3>
          <div className="grid gap-4">
            {articles.map((article) => (
              <Card key={article.id}>
                <CardHeader>
                  <CardTitle className="text-lg">{article.title}</CardTitle>
                  <CardDescription>{article.summary}</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div>
                      <span className="text-sm font-medium">SEO标题：</span>
                      <span className="text-sm text-muted-foreground ml-2">{article.seoTitle}</span>
                    </div>
                    <div>
                      <span className="text-sm font-medium">关键词：</span>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {article.keywords.map((keyword) => (
                          <Badge key={keyword} variant="outline" className="text-xs">
                            {keyword}
                          </Badge>
                        ))}
                      </div>
                    </div>
                    <div className="text-sm text-muted-foreground">生成时间：{article.createdAt.toLocaleString()}</div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
