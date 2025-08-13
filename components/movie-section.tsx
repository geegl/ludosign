import { Suspense } from "react"
import { MovieCard } from "./movie-card"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { movieService, type MovieCategory } from "@/lib/movie-service"

interface MovieSectionProps {
  category: MovieCategory
  limit?: number
}

async function MovieGrid({ category, limit = 8 }: MovieSectionProps) {
  try {
    const response = await movieService.getMoviesByCategory(category.id)
    const movies = response.results.slice(0, limit)

    if (movies.length === 0) {
      return (
        <Card className="p-6">
          <CardContent>
            <p className="text-center text-muted-foreground">暂无电影数据</p>
          </CardContent>
        </Card>
      )
    }

    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {movies.map((movie) => (
          <MovieCard key={movie.id} movie={movie} />
        ))}
      </div>
    )
  } catch (error) {
    return (
      <Card className="p-6">
        <CardContent>
          <p className="text-center text-muted-foreground">加载失败，请稍后重试</p>
        </CardContent>
      </Card>
    )
  }
}

function MovieGridSkeleton({ limit = 8 }: { limit?: number }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
      {Array.from({ length: limit }).map((_, i) => (
        <Card key={i} className="overflow-hidden">
          <Skeleton className="aspect-[2/3] w-full" />
          <div className="p-4 space-y-2">
            <Skeleton className="h-5 w-3/4" />
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        </Card>
      ))}
    </div>
  )
}

export function MovieSection({ category, limit }: MovieSectionProps) {
  return (
    <section className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-semibold">{category.name}</h2>
          <p className="text-sm text-muted-foreground mt-1">{category.description}</p>
        </div>
      </div>

      <Suspense fallback={<MovieGridSkeleton limit={limit} />}>
        <MovieGrid category={category} limit={limit} />
      </Suspense>
    </section>
  )
}
