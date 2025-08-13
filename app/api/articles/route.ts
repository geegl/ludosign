import { NextResponse } from "next/server"
import { DatabaseService } from "@/lib/supabase/server"

export async function GET() {
  try {
    const db = new DatabaseService()
    const articles = await db.getArticles(50, 0)

    return NextResponse.json({ articles })
  } catch (error) {
    console.error("Error fetching articles:", error)
    return NextResponse.json({ error: "Failed to fetch articles" }, { status: 500 })
  }
}
