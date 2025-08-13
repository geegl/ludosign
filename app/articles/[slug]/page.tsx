import { Suspense } from "react"
import { notFound } from "next/navigation"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { ArrowLeft, Calendar, User } from "lucide-react"
import { generateArticleMetadata, generateArticleJsonLd } from "@/lib/seo"

interface ArticlePageProps {
  params: { slug: string }
}

// Mock article data - in production, this would come from a database
const mockArticle = {
  id: "1",
  title: "Avatar: The Way of Water - A Perfect Fusion of Visual Spectacle and Emotional Depth",
  content: `
# Avatar: The Way of Water - A Perfect Fusion of Visual Spectacle and Emotional Depth

After 13 years, James Cameron finally returns to the big screen with "Avatar: The Way of Water." This highly anticipated sequel not only breaks new ground in visual effects technology but also demonstrates unprecedented depth in emotional storytelling.

## Continuation of Visual Revolution

"Avatar: The Way of Water" continues the revolutionary breakthrough in visual effects from its predecessor. Cameron and his team's innovations in underwater filming technology present audiences with an unseen oceanic world of Pandora. Every frame is as exquisite as a work of art, and the design of marine life is full of imagination and vitality.

## Family Emotion at the Core

Compared to the first film, the sequel focuses more on depicting family emotions. The family life of Jake Sully and Neytiri, as well as their relationships with their children, becomes the emotional core of the entire story. This portrayal of family bonds allows audiences to feel deep emotional resonance while enjoying the visual spectacle.

## Deepening Environmental Themes

The film continues to deepen environmental themes, conveying the importance of protecting the natural environment through the display of marine ecology. This thematic expression is not heavy-handed but cleverly integrated into the plot, allowing audiences to think about the relationship between humans and nature while being entertained.

## Perfect Combination of Technology and Art

"Avatar: The Way of Water" proves that technology and art can be perfectly combined. Advanced filming technology serves the narrative rather than mere technical showing off. Every special effects shot has its meaning and serves the emotional expression of the entire story.

## Conclusion

"Avatar: The Way of Water" is not only a visual feast but also an emotionally rich family epic. It successfully finds a balance between commercial entertainment and artistic expression, bringing audiences an unforgettable viewing experience. This film once again proves Cameron's genius in filmmaking and points the way for future film technology development.
  `,
  summary:
    "In-depth analysis of Avatar: The Way of Water's visual innovation, emotional core, and environmental themes, exploring the perfect fusion of technology and art.",
  keywords: ["Avatar", "movie review", "visual effects", "environmental themes", "family emotions"],
  createdAt: new Date("2024-01-15"),
  author: "CineScope Editorial Team",
  seoTitle: "Avatar: The Way of Water Review - Visual and Emotional Double Impact",
  metaDescription:
    "Professional review of Avatar: The Way of Water, analyzing visual innovation, emotional core, and environmental themes.",
  slug: "avatar-way-of-water-review",
}

export async function generateMetadata({ params }: ArticlePageProps) {
  // In production, fetch article from database based on slug
  const article = mockArticle
  if (!article) return {}

  return generateArticleMetadata(article)
}

async function ArticleContent({ slug }: { slug: string }) {
  // In production, fetch article from database based on slug
  const article = mockArticle

  if (!article) {
    notFound()
  }

  const jsonLd = generateArticleJsonLd(article)

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <article className="max-w-4xl mx-auto">
        <header className="mb-8">
          <h1 className="text-4xl font-bold mb-4">{article.title}</h1>
          <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground mb-4">
            <div className="flex items-center gap-1">
              <User className="w-4 h-4" />
              <span>{article.author}</span>
            </div>
            <div className="flex items-center gap-1">
              <Calendar className="w-4 h-4" />
              <span>{article.createdAt.toLocaleDateString()}</span>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 mb-6">
            {article.keywords.map((keyword) => (
              <Badge key={keyword} variant="secondary">
                {keyword}
              </Badge>
            ))}
          </div>
          <p className="text-lg text-muted-foreground leading-relaxed">{article.summary}</p>
        </header>

        <div className="prose prose-lg max-w-none">
          <div dangerouslySetInnerHTML={{ __html: article.content.replace(/\n/g, "<br>") }} />
        </div>
      </article>
    </>
  )
}

export default function ArticlePage({ params }: ArticlePageProps) {
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b">
        <div className="container mx-auto px-4 py-4">
          <Link href="/">
            <Button variant="ghost">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Home
            </Button>
          </Link>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <Suspense fallback={<ArticleSkeleton />}>
          <ArticleContent slug={params.slug} />
        </Suspense>
      </main>
    </div>
  )
}

function ArticleSkeleton() {
  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="space-y-4">
        <Skeleton className="h-12 w-3/4" />
        <div className="flex gap-4">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-4 w-32" />
        </div>
        <div className="flex gap-2">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-6 w-16" />
          ))}
        </div>
        <Skeleton className="h-6 w-full" />
      </div>
      <div className="space-y-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <Skeleton key={i} className="h-4 w-full" />
        ))}
      </div>
    </div>
  )
}
