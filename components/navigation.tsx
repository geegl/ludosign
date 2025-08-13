import Link from "next/link"
import { Button } from "@/components/ui/button"
import { movieCategories } from "@/lib/movie-service"

export function Navigation() {
  return (
    <nav className="border-b">
      <div className="container mx-auto px-4 py-4">
        <div className="flex items-center justify-between">
          <Link href="/" className="text-2xl font-bold">
            Ludosign
          </Link>

          <div className="hidden md:flex items-center space-x-6">
            {movieCategories.map((category) => (
              <Link
                key={category.id}
                href={`/movies/category/${category.id}`}
                className="text-sm hover:text-primary transition-colors"
              >
                {category.name}
              </Link>
            ))}
            <Link href="/admin" className="text-sm hover:text-primary transition-colors">
              Admin Panel
            </Link>
          </div>

          <div className="md:hidden">
            <Button variant="ghost" size="sm">
              Menu
            </Button>
          </div>
        </div>
      </div>
    </nav>
  )
}
