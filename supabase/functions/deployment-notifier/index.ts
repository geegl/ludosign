import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"
import { Deno } from "https://deno.land/std@0.168.0/node/global.ts"

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders })
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
    )

    const { articles_generated } = await req.json()

    const vercelWebhookUrl = Deno.env.get("VERCEL_WEBHOOK_URL")
    const webhookSecret = Deno.env.get("SUPABASE_WEBHOOK_SECRET")

    if (vercelWebhookUrl && webhookSecret && articles_generated > 0) {
      const notifyResponse = await fetch(vercelWebhookUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-webhook-secret": webhookSecret,
        },
        body: JSON.stringify({
          articles_generated,
          trigger_deployment: true,
          timestamp: new Date().toISOString(),
        }),
      })

      if (notifyResponse.ok) {
        // Log successful notification
        await supabaseClient.from("automation_logs").insert({
          task_name: "deployment_notification",
          status: "completed",
          started_at: new Date().toISOString(),
          completed_at: new Date().toISOString(),
          result_data: {
            articles_generated,
            vercel_notified: true,
          },
        })

        return new Response(
          JSON.stringify({
            success: true,
            message: "Vercel deployment notification sent",
            articles_generated,
          }),
          {
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          },
        )
      } else {
        throw new Error(`Vercel notification failed: ${notifyResponse.status}`)
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        message: "No deployment notification needed",
        articles_generated: articles_generated || 0,
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      },
    )
  } catch (error) {
    console.error("Deployment notifier error:", error)

    return new Response(
      JSON.stringify({
        success: false,
        error: error.message,
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 500,
      },
    )
  }
})
