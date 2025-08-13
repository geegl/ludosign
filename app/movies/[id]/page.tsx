import { Suspense } from "react"
import Image from "next/image"
import { notFound } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Star, Calendar, Clock, Globe, ArrowLeft } from "lucide-react"
import Link from "next/link"
import { movieService } from "@/lib/movie-service"
import { getImageUrl, getBackdropUrl } from "@/lib/tmdb"
import { generateMovieMetadata, generateMovieJsonLd } from "@/lib/seo"

interface MoviePageProps {
  params: { id: string }
}

export async function generateMetadata({ params }: MoviePageProps) {
  try {
    const movieId = Number.parseInt(params.id)
    if (isNaN(movieId)) return {}

    const movie = await movieService.getMovieDetails(movieId)
    return generateMovieMetadata(movie)
  } catch {
    return {}
  }
}

async function MovieDetails({ movieId }: { movieId: number }) {
  try {
    const movie = await movieService.getMovieDetails(movieId)

    if (!movie) {
      notFound()
    }

    const releaseYear = new Date(movie.release_date).getFullYear()
    const rating = movie.vote_average.toFixed(1)
    const runtime = (movie as any).runtime || 0

    const jsonLd = generateMovieJsonLd(movie)

    return (
      <>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
        <div className="space-y-8">
          {/* Hero Section */}
          <div className="relative h-[400px] md:h-[500px] overflow-hidden rounded-lg">
            <Image
              src={getBackdropUrl(movie.backdrop_path) || "/placeholder.svg"}
              alt={movie.title}
              fill
              className="object-cover"
              priority
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
            <div className="absolute bottom-6 left-6 right-6 text-white">
              <h1 className="text-4xl md:text-5xl font-bold mb-4">{movie.title}</h1>
              <div className="flex flex-wrap items-center gap-4 text-sm">
                <div className="flex items-center gap-1">
                  <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                  <span>{rating}/10</span>
                </div>
                <div className="flex items-center gap-1">
                  <Calendar className="w-4 h-4" />
                  <span>{releaseYear}</span>
                </div>
                {runtime > 0 && (
                  <div className="flex items-center gap-1">
                    <Clock className="w-4 h-4" />
                    <span>{runtime} minutes</span>
                  </div>
                )}
                <div className="flex items-center gap-1">
                  <Globe className="w-4 h-4" />
                  <span>{movie.original_language.toUpperCase()}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Content Section */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Main Content */}
            <div className="lg:col-span-2 space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Plot Summary</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground leading-relaxed">
                    {movie.overview || "No plot summary available"}
                  </p>
                </CardContent>
              </Card>

              {/* Related Articles Section */}
              <Card>
                <CardHeader>
                  <CardTitle>Related Articles</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground">AI-generated in-depth film reviews coming soon...</p>
                  <Button variant="outline" className="mt-4 bg-transparent">
                    Generate AI Review
                  </Button>
                </CardContent>
              </Card>
            </div>

            {/* Sidebar */}
            <div className="space-y-6">
              {/* Poster */}
              <Card>
                <CardContent className="p-0">
                  <div className="relative aspect-[2/3]">
                    <Image
                      src={getImageUrl(movie.poster_path) || "/placeholder.svg"}
                      alt={movie.title}
                      fill
                      className="object-cover rounded-lg"
                    />
                  </div>
                </CardContent>
              </Card>

              {/* Movie Stats */}
              <Card>
                <CardHeader>
                  <CardTitle>Movie Information</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Rating</span>
                    <span className="font-medium">{rating}/10</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Vote Count</span>
                    <span className="font-medium">{movie.vote_count.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Popularity</span>
                    <span className="font-medium">{Math.round(movie.popularity)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Release Date</span>
                    <span className="font-medium">{movie.release_date}</span>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </>
    )
  } catch (error) {
    console.error("Error loading movie details:", error)
    notFound()
  }
}

export default function MoviePage({ params }: MoviePageProps) {
  const movieId = Number.parseInt(params.id)

  if (isNaN(movieId)) {
    notFound()
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b">
        <div className="container mx-auto px-4 py-4">
          <Link href="/">
            <Button variant="ghost" className="mb-2">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Home
            </Button>
          </Link>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <Suspense fallback={<MovieDetailsSkeleton />}>
          <MovieDetails movieId={movieId} />
        </Suspense>
      </main>
    </div>
  )
}

function MovieDetailsSkeleton() {
  return (
    <div className="space-y-8">
      <Skeleton className="h-[400px] md:h-[500px] w-full rounded-lg" />
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <Skeleton className="h-6 w-32" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-4 w-full mb-2" />
              <Skeleton className="h-4 w-full mb-2" />
              <Skeleton className="h-4 w-3/4" />
            </CardContent>
          </Card>
        </div>
        <div className="space-y-6">
          <Skeleton className="aspect-[2/3] w-full rounded-lg" />
          <Card>
            <CardHeader>
              <Skeleton className="h-6 w-24" />
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="flex justify-between">
                    <Skeleton className="h-4 w-16" />
                    <Skeleton className="h-4 w-20" />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
