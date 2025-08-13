import type { Metadata } from "next"
import type { Movie } from "./tmdb"
import type { ArticleData } from "./ai-article-service"

export function generateMovieMetadata(movie: Movie): Metadata {
  const title = `${movie.title} (${new Date(movie.release_date).getFullYear()}) - Movie Review & Details`
  const description = movie.overview
    ? `${movie.overview.slice(0, 150)}... Read full plot summary, cast details, and professional movie reviews.`
    : `${movie.title} movie details page with plot summary, release information, ratings, and professional film analysis.`

  return {
    title,
    description,
    keywords: [
      movie.title,
      "movie",
      "film review",
      "plot summary",
      "movie rating",
      new Date(movie.release_date).getFullYear().toString(),
      "cinema",
      "film analysis",
    ],
    openGraph: {
      title,
      description,
      type: "video.movie",
      images: [
        {
          url: `https://image.tmdb.org/t/p/w1280${movie.backdrop_path}`,
          width: 1280,
          height: 720,
          alt: `${movie.title} movie poster`,
        },
      ],
      siteName: "CineScope News",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [`https://image.tmdb.org/t/p/w1280${movie.backdrop_path}`],
    },
    alternates: {
      canonical: `/movies/${movie.id}`,
    },
  }
}

export function generateArticleMetadata(article: ArticleData): Metadata {
  return {
    title: article.seoTitle,
    description: article.metaDescription,
    keywords: article.keywords,
    authors: [{ name: "CineScope Editorial Team" }],
    openGraph: {
      title: article.seoTitle,
      description: article.metaDescription,
      type: "article",
      publishedTime: article.createdAt.toISOString(),
      authors: ["CineScope Editorial Team"],
      siteName: "CineScope News",
    },
    twitter: {
      card: "summary",
      title: article.seoTitle,
      description: article.metaDescription,
    },
    alternates: {
      canonical: `/articles/${article.slug}`,
    },
  }
}

export function generateCategoryMetadata(categoryName: string, categoryDescription: string): Metadata {
  const title = `${categoryName} - CineScope News`
  const description = `${categoryDescription}. Discover curated movie recommendations, professional film reviews, and latest cinema news.`

  return {
    title,
    description,
    keywords: [categoryName, "movies", "film recommendations", "movie reviews", "cinema news"],
    openGraph: {
      title,
      description,
      type: "website",
      siteName: "CineScope News",
    },
    twitter: {
      card: "summary",
      title,
      description,
    },
  }
}

// Generate JSON-LD structured data
export function generateMovieJsonLd(movie: Movie) {
  return {
    "@context": "https://schema.org",
    "@type": "Movie",
    name: movie.title,
    description: movie.overview,
    datePublished: movie.release_date,
    aggregateRating: {
      "@type": "AggregateRating",
      ratingValue: movie.vote_average,
      ratingCount: movie.vote_count,
      bestRating: 10,
      worstRating: 0,
    },
    image: `https://image.tmdb.org/t/p/w500${movie.poster_path}`,
    url: `/movies/${movie.id}`,
    genre: movie.genre_ids?.map((id) => getGenreName(id)).filter(Boolean) || [],
  }
}

export function generateArticleJsonLd(article: ArticleData) {
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: article.title,
    description: article.summary,
    author: {
      "@type": "Organization",
      name: "CineScope Editorial Team",
    },
    publisher: {
      "@type": "Organization",
      name: "CineScope News",
      logo: {
        "@type": "ImageObject",
        url: "/logo.png",
      },
    },
    datePublished: article.createdAt.toISOString(),
    dateModified: article.createdAt.toISOString(),
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": `/articles/${article.slug}`,
    },
    keywords: article.keywords.join(", "),
    wordCount: article.content.split(/\s+/).length,
  }
}

export function generateWebsiteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "CineScope News",
    description: "Latest movie news and AI-powered film reviews",
    url: "/",
    potentialAction: {
      "@type": "SearchAction",
      target: "/search?q={search_term_string}",
      "query-input": "required name=search_term_string",
    },
  }
}

export function generateBreadcrumbJsonLd(items: Array<{ name: string; url: string }>) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  }
}

// Helper function to get genre names
function getGenreName(genreId: number): string | null {
  const genres: Record<number, string> = {
    28: "Action",
    12: "Adventure",
    16: "Animation",
    35: "Comedy",
    80: "Crime",
    99: "Documentary",
    18: "Drama",
    10751: "Family",
    14: "Fantasy",
    36: "History",
    27: "Horror",
    10402: "Music",
    9648: "Mystery",
    10749: "Romance",
    878: "Science Fiction",
    10770: "TV Movie",
    53: "Thriller",
    10752: "War",
    37: "Western",
  }
  return genres[genreId] || null
}

// SEO optimization utilities
export function optimizeTitle(title: string, maxLength = 60): string {
  if (title.length <= maxLength) return title
  return title.substring(0, maxLength - 3) + "..."
}

export function optimizeDescription(description: string, maxLength = 160): string {
  if (description.length <= maxLength) return description
  return description.substring(0, maxLength - 3) + "..."
}

export function generateKeywords(baseKeywords: string[], additionalKeywords: string[] = []): string[] {
  const allKeywords = [...baseKeywords, ...additionalKeywords]
  return [...new Set(allKeywords)].slice(0, 10) // Remove duplicates and limit to 10
}
