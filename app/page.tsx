import { Navigation } from "@/components/navigation"
import { MovieSection } from "@/components/movie-section"
import { CookieConsent } from "@/components/cookie-consent"
import { movieCategories } from "@/lib/movie-service"

export default function HomePage() {
  return (
    <div className="min-h-screen bg-background">
      <Navigation />

      {/* Hero Section */}
      <section className="bg-gradient-to-r from-blue-600 to-purple-600 text-white py-16">
        <div className="container mx-auto px-4 text-center">
          <h1 className="text-4xl md:text-6xl font-bold mb-4">Ludosign</h1>
          <p className="text-xl md:text-2xl mb-8">Unlock Your Next Movie Night</p>
          <p className="text-lg opacity-90">
            Discover trending movies and AI-powered reviews for your perfect cinema experience
          </p>
        </div>
      </section>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-12 space-y-16">
        {movieCategories.map((category) => (
          <MovieSection key={category.id} category={category} limit={8} />
        ))}
      </main>

      {/* Footer */}
      <footer className="border-t mt-16 bg-muted/30">
        <div className="container mx-auto px-4 py-8">
          <div className="text-center space-y-4">
            <p className="text-sm text-muted-foreground">© 2025 Ludosign. All rights reserved.</p>
            <div className="flex justify-center space-x-6 text-sm text-muted-foreground">
              <a href="/privacy-policy" className="hover:text-primary transition-colors">
                Privacy Policy
              </a>
              <a href="/terms-of-service" className="hover:text-primary transition-colors">
                Terms of Service
              </a>
              <a href="/cookie-policy" className="hover:text-primary transition-colors">
                Cookie Policy
              </a>
            </div>
          </div>
        </div>
      </footer>

      <CookieConsent />
    </div>
  )
}
