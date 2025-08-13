import { notFound } from "next/navigation"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { ArrowLeft } from "lucide-react"
import { MovieSection } from "@/components/movie-section"
import { movieCategories } from "@/lib/movie-service"
import { generateCategoryMetadata } from "@/lib/seo"

interface CategoryPageProps {
  params: { category: string }
}

export async function generateMetadata({ params }: CategoryPageProps) {
  const category = movieCategories.find((cat) => cat.id === params.category)
  if (!category) return {}

  return generateCategoryMetadata(category.name, category.description)
}

export default function CategoryPage({ params }: CategoryPageProps) {
  const category = movieCategories.find((cat) => cat.id === params.category)

  if (!category) {
    notFound()
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b">
        <div className="container mx-auto px-4 py-6">
          <Link href="/">
            <Button variant="ghost" className="mb-4">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Home
            </Button>
          </Link>
          <h1 className="text-3xl font-bold">{category.name}</h1>
          <p className="text-muted-foreground mt-1">{category.description}</p>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <MovieSection category={category} limit={20} />
      </main>
    </div>
  )
}
