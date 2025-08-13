import { type NextRequest, NextResponse } from "next/server"

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { articles_generated, trigger_deployment } = body

    // Verify webhook secret
    const webhookSecret = request.headers.get("x-webhook-secret")
    if (webhookSecret !== process.env.SUPABASE_WEBHOOK_SECRET) {
      return NextResponse.json({ error: "Unauthorized webhook" }, { status: 401 })
    }

    if (trigger_deployment && articles_generated > 0) {
      const deployHookUrl = process.env.VERCEL_DEPLOY_HOOK_URL

      if (deployHookUrl) {
        const deployResponse = await fetch(deployHookUrl, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            reason: "Supabase content generation completed",
            articles_generated,
          }),
        })

        if (deployResponse.ok) {
          return NextResponse.json({
            success: true,
            message: `Immediate deployment triggered - ${articles_generated} articles generated`,
            articles_generated,
          })
        } else {
          throw new Error(`Deploy hook failed: ${deployResponse.status}`)
        }
      }
    }

    return NextResponse.json({
      success: true,
      message: "Webhook received but no deployment triggered",
      articles_generated: articles_generated || 0,
    })
  } catch (error) {
    console.error("Webhook processing failed:", error)

    return NextResponse.json(
      {
        success: false,
        error: "Webhook processing failed",
        message: error.message,
      },
      { status: 500 },
    )
  }
}
