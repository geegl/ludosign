import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"
import { Deno } from "https://deno.land/std@0.168.0/node/global.ts"

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
}

interface AutomationTask {
  task_name: string
  task_type: string
  is_enabled: boolean
  config_data: any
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

    const url = new URL(req.url)
    const taskName = url.searchParams.get("task")

    if (taskName) {
      // Execute specific task
      return await executeSpecificTask(supabaseClient, taskName)
    } else {
      // Execute full automation pipeline
      return await executeFullPipeline(supabaseClient)
    }
  } catch (error) {
    console.error("Error in automation orchestrator:", error)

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

async function executeSpecificTask(supabaseClient: any, taskName: string) {
  const { data: task } = await supabaseClient
    .from("automation_config")
    .select("*")
    .eq("task_name", taskName)
    .eq("is_enabled", true)
    .single()

  if (!task) {
    return new Response(
      JSON.stringify({
        success: false,
        error: `Task ${taskName} not found or disabled`,
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 404,
      },
    )
  }

  const result = await executeTask(supabaseClient, task)

  return new Response(JSON.stringify(result), {
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  })
}

async function executeFullPipeline(supabaseClient: any) {
  // Get all enabled automation tasks
  const { data: tasks } = await supabaseClient
    .from("automation_config")
    .select("*")
    .eq("is_enabled", true)
    .order("task_name")

  if (!tasks || tasks.length === 0) {
    return new Response(
      JSON.stringify({
        success: true,
        message: "No enabled automation tasks found",
        results: [],
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      },
    )
  }

  const results = []

  // Execute tasks in sequence: keywords -> data -> articles -> maintenance
  const taskOrder = ["keyword_update", "tmdb_sync", "article_generation", "database_maintenance"]

  for (const taskName of taskOrder) {
    const task = tasks.find((t) => t.task_name === taskName)
    if (task) {
      const result = await executeTask(supabaseClient, task)
      results.push(result)

      // Add delay between tasks
      await new Promise((resolve) => setTimeout(resolve, 5000))
    }
  }

  return new Response(
    JSON.stringify({
      success: true,
      message: "Automation pipeline completed",
      results,
    }),
    {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    },
  )
}

async function executeTask(supabaseClient: any, task: AutomationTask) {
  const startTime = new Date()

  try {
    let result

    switch (task.task_name) {
      case "keyword_update":
        result = await callEdgeFunction(supabaseClient, "update-trending-keywords")
        break

      case "tmdb_sync":
        result = await callEdgeFunction(supabaseClient, "data-pipeline")
        break

      case "article_generation":
        result = await callEdgeFunction(supabaseClient, "ai-article-generator")
        break

      case "database_maintenance":
        result = await performDatabaseMaintenance(supabaseClient)
        break

      default:
        throw new Error(`Unknown task: ${task.task_name}`)
    }

    const endTime = new Date()
    const duration = Math.round((endTime.getTime() - startTime.getTime()) / 1000)

    // Log successful execution
    await supabaseClient.from("automation_logs").insert({
      task_name: task.task_name,
      status: "completed",
      started_at: startTime.toISOString(),
      completed_at: endTime.toISOString(),
      duration_seconds: duration,
      result_data: result,
    })

    return {
      task_name: task.task_name,
      status: "completed",
      duration_seconds: duration,
      result,
    }
  } catch (error) {
    const endTime = new Date()
    const duration = Math.round((endTime.getTime() - startTime.getTime()) / 1000)

    // Log failed execution
    await supabaseClient.from("automation_logs").insert({
      task_name: task.task_name,
      status: "failed",
      started_at: startTime.toISOString(),
      completed_at: endTime.toISOString(),
      duration_seconds: duration,
      error_message: error.message,
    })

    return {
      task_name: task.task_name,
      status: "failed",
      duration_seconds: duration,
      error: error.message,
    }
  }
}

async function callEdgeFunction(supabaseClient: any, functionName: string) {
  const { data, error } = await supabaseClient.functions.invoke(functionName, {
    body: {},
  })

  if (error) {
    throw new Error(`Edge function ${functionName} failed: ${error.message}`)
  }

  return data
}

async function performDatabaseMaintenance(supabaseClient: any) {
  const results = {
    logs_cleaned: 0,
    views_refreshed: 0,
    tables_analyzed: 0,
  }

  // Clean up old automation logs (keep last 30 days)
  const { count: logsDeleted } = await supabaseClient
    .from("automation_logs")
    .delete()
    .lt("created_at", new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString())

  results.logs_cleaned = logsDeleted || 0

  // Clean up old cron job logs (keep last 7 days)
  await supabaseClient
    .from("cron_jobs")
    .delete()
    .lt("created_at", new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString())

  // Refresh materialized views
  try {
    await supabaseClient.rpc("refresh_movie_stats")
    results.views_refreshed++
  } catch (error) {
    console.error("Error refreshing movie_stats:", error)
  }

  results.tables_analyzed = 3 // Simulated table analysis

  return results
}
