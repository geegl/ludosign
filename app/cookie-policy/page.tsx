import { Navigation } from "@/components/navigation"
import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Cookie Policy",
  description: "Learn about how Ludosign uses cookies and similar technologies.",
}

export default function CookiePolicyPage() {
  return (
    <div className="min-h-screen bg-background">
      <Navigation />

      <main className="container mx-auto px-4 py-12 max-w-4xl">
        <h1 className="text-3xl font-bold mb-8">Cookie Policy</h1>

        <div className="prose prose-gray max-w-none space-y-6">
          <p className="text-muted-foreground">
            <strong>Last updated:</strong> {new Date().toLocaleDateString()}
          </p>

          <section>
            <h2 className="text-2xl font-semibold mb-4">What Are Cookies</h2>
            <p>
              Cookies are small text files that are stored on your device when you visit our website. They help us
              provide you with a better experience by remembering your preferences and analyzing how you use our site.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">Types of Cookies We Use</h2>

            <div className="space-y-4">
              <div>
                <h3 className="text-lg font-semibold">Essential Cookies</h3>
                <p>These cookies are necessary for the website to function properly and cannot be disabled.</p>
              </div>

              <div>
                <h3 className="text-lg font-semibold">Analytics Cookies</h3>
                <p>We use Google Analytics to understand how visitors interact with our website.</p>
              </div>

              <div>
                <h3 className="text-lg font-semibold">Preference Cookies</h3>
                <p>These cookies remember your choices and preferences to provide a personalized experience.</p>
              </div>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">Managing Cookies</h2>
            <p>You can control and manage cookies in several ways:</p>
            <ul className="list-disc pl-6 space-y-2">
              <li>Use our cookie consent banner to accept or decline cookies</li>
              <li>Adjust your browser settings to block or delete cookies</li>
              <li>Use browser extensions that manage cookies automatically</li>
            </ul>
            <p>Please note that disabling certain cookies may affect the functionality of our website.</p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">Contact Us</h2>
            <p>If you have any questions about our use of cookies, please contact us at privacy@ludosign.com</p>
          </section>
        </div>
      </main>
    </div>
  )
}
