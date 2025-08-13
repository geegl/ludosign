import { ArticleGenerator } from "@/components/article-generator"

export default function AdminPage() {
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b">
        <div className="container mx-auto px-4 py-6">
          <h1 className="text-3xl font-bold">Content Management Dashboard</h1>
          <p className="text-muted-foreground mt-1">AI-powered movie article generation and management</p>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <ArticleGenerator />
      </main>
    </div>
  )
}
