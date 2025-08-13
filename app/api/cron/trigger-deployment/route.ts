import { type NextRequest, NextResponse } from "next/server"

export async function GET(request: NextRequest) {
  // Verify cron secret for security
  const authHeader = request.headers.get("authorization")
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    const supabaseUrl = process.env.SUPABASE_URL
    const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY

    if (!supabaseUrl || !supabaseKey) {
      throw new Error("Supabase configuration missing")
    }

    // Check if new articles were generated in the last 24 hours
    const response = await fetch(
      `${supabaseUrl}/rest/v1/articles?select=count&created_at=gte.${new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()}`,
      {
        headers: {
          apikey: supabaseKey,
          Authorization: `Bearer ${supabaseKey}`,
          "Content-Type": "application/json",
        },
      },
    )

    const data = await response.json()
    const newArticleCount = data?.[0]?.count || 0

    if (newArticleCount > 0) {
      // Trigger Vercel deployment via webhook if new content exists
      const deployHookUrl = process.env.VERCEL_DEPLOY_HOOK_URL

      if (deployHookUrl) {
        const deployResponse = await fetch(deployHookUrl, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            reason: "New content available",
            articles_count: newArticleCount,
          }),
        })

        if (deployResponse.ok) {
          return NextResponse.json({
            success: true,
            message: `Deployment triggered - ${newArticleCount} new articles found`,
            articles_count: newArticleCount,
          })
        } else {
          throw new Error(`Deploy hook failed: ${deployResponse.status}`)
        }
      } else {
        return NextResponse.json({
          success: true,
          message: `${newArticleCount} new articles found, but no deploy hook configured`,
          articles_count: newArticleCount,
        })
      }
    } else {
      return NextResponse.json({
        success: true,
        message: "No new content - deployment skipped",
        articles_count: 0,
      })
    }
  } catch (error) {
    console.error("Deployment trigger failed:", error)

    return NextResponse.json(
      {
        success: false,
        error: "Deployment trigger failed",
        message: error.message,
      },
      { status: 500 },
    )
  }
}
