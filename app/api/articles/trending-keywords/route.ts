import { NextResponse } from "next/server"
import { aiArticleService } from "@/lib/ai-article-service"

export async function GET() {
  try {
    const keywords = await aiArticleService.getTrendingKeywords(10)
    return NextResponse.json({ keywords })
  } catch (error) {
    console.error("Error fetching trending keywords:", error)
    return NextResponse.json({ error: "Failed to fetch keywords" }, { status: 500 })
  }
}
