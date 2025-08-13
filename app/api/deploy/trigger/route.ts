export async function POST(request: Request) {
  try {
    const { secret } = await request.json()

    // 验证密钥
    if (secret !== process.env.SUPABASE_WEBHOOK_SECRET) {
      return Response.json({ error: "Unauthorized" }, { status: 401 })
    }

    // 使用Vercel API触发部署
    const response = await fetch(`https://api.vercel.com/v9/projects/${process.env.VERCEL_PROJECT_ID}/deployments`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.VERCEL_TOKEN}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        name: "ludosign-auto-deploy",
        target: "production",
      }),
    })

    if (!response.ok) {
      throw new Error("Deployment failed")
    }

    const deployment = await response.json()
    return Response.json({
      success: true,
      deploymentId: deployment.id,
      url: deployment.url,
    })
  } catch (error) {
    console.error("Deployment error:", error)
    return Response.json({ error: "Deployment failed" }, { status: 500 })
  }
}
