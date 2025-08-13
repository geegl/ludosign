// Google Analytics and SEO tracking utilities
export function trackPageView(url: string) {
  if (typeof window !== "undefined" && window.gtag) {
    window.gtag("config", process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID!, {
      page_path: url,
    })
  }
}

export function trackEvent(action: string, category: string, label?: string, value?: number) {
  if (typeof window !== "undefined" && window.gtag) {
    window.gtag("event", action, {
      event_category: category,
      event_label: label,
      value: value,
    })
  }
}

// SEO performance tracking
export function trackSEOMetrics(pageType: string, loadTime: number) {
  trackEvent("page_load_time", "SEO", pageType, loadTime)
}

export function trackArticleEngagement(articleId: string, action: "view" | "share" | "complete_read") {
  trackEvent(action, "Article", articleId)
}

declare global {
  interface Window {
    gtag: (command: string, targetId: string, config?: object) => void
  }
}
