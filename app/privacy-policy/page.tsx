import { Navigation } from "@/components/navigation"
import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "Ludosign's privacy policy and data protection practices in compliance with GDPR and CCPA.",
}

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-background">
      <Navigation />

      <main className="container mx-auto px-4 py-12 max-w-4xl">
        <h1 className="text-3xl font-bold mb-8">Privacy Policy</h1>

        <div className="prose prose-gray max-w-none space-y-6">
          <p className="text-muted-foreground">
            <strong>Last updated:</strong> {new Date().toLocaleDateString()}
          </p>

          <section>
            <h2 className="text-2xl font-semibold mb-4">1. Information We Collect</h2>
            <p>
              Ludosign collects information to provide better services to our users. We collect information in the
              following ways:
            </p>
            <ul className="list-disc pl-6 space-y-2">
              <li>
                <strong>Usage Data:</strong> We collect information about how you use our service, including pages
                visited and time spent.
              </li>
              <li>
                <strong>Device Information:</strong> We collect device-specific information such as browser type and IP
                address.
              </li>
              <li>
                <strong>Cookies:</strong> We use cookies and similar technologies to enhance your experience.
              </li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">2. How We Use Information</h2>
            <p>We use the information we collect to:</p>
            <ul className="list-disc pl-6 space-y-2">
              <li>Provide and improve our movie recommendation services</li>
              <li>Analyze usage patterns to enhance user experience</li>
              <li>Generate personalized movie recommendations</li>
              <li>Ensure the security and integrity of our service</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">3. Your Rights (GDPR & CCPA)</h2>
            <p>Under GDPR and CCPA, you have the right to:</p>
            <ul className="list-disc pl-6 space-y-2">
              <li>
                <strong>Access:</strong> Request access to your personal data
              </li>
              <li>
                <strong>Rectification:</strong> Request correction of inaccurate data
              </li>
              <li>
                <strong>Erasure:</strong> Request deletion of your personal data
              </li>
              <li>
                <strong>Portability:</strong> Request transfer of your data
              </li>
              <li>
                <strong>Opt-out:</strong> Opt-out of the sale of personal information (CCPA)
              </li>
            </ul>
            <p>To exercise these rights, please contact us at privacy@ludosign.com</p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">4. Data Retention</h2>
            <p>
              We retain personal information only as long as necessary to provide our services and comply with legal
              obligations. Usage data is typically retained for 24 months unless you request deletion.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">5. Third-Party Services</h2>
            <p>
              We use third-party services including The Movie Database (TMDB) for movie data and analytics services.
              These services have their own privacy policies governing the use of your information.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">6. Contact Us</h2>
            <p>If you have any questions about this Privacy Policy, please contact us at:</p>
            <p>
              Email: privacy@ludosign.com
              <br />
              Address: [Your Business Address]
            </p>
          </section>
        </div>
      </main>
    </div>
  )
}
