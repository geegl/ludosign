-- Add deployment notification triggers
CREATE OR REPLACE FUNCTION notify_vercel_deployment()
RETURNS TRIGGER AS $$
DECLARE
  recent_articles_count INTEGER;
BEGIN
  -- Count articles created in the last hour
  SELECT COUNT(*) INTO recent_articles_count
  FROM articles 
  WHERE created_at > NOW() - INTERVAL '1 hour'
  AND status = 'published';

  -- If we have 5 or more new articles, trigger deployment notification
  IF recent_articles_count >= 5 THEN
    -- Call the deployment notifier Edge Function
    PERFORM net.http_post(
      url := current_setting('app.vercel_webhook_url', true),
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'x-webhook-secret', current_setting('app.webhook_secret', true)
      ),
      body := jsonb_build_object(
        'articles_generated', recent_articles_count,
        'trigger_deployment', true,
        'timestamp', NOW()
      )::text
    );
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for deployment notification
DROP TRIGGER IF EXISTS trigger_deployment_notification ON articles;
CREATE TRIGGER trigger_deployment_notification
  AFTER INSERT ON articles
  FOR EACH STATEMENT
  EXECUTE FUNCTION notify_vercel_deployment();

-- Add configuration settings
INSERT INTO automation_config (task_name, task_type, schedule_expression, config_data) VALUES
('deployment_trigger', 'deployment', '0 6 * * *', '{"description": "Daily deployment trigger check", "timeout_minutes": 5}')
ON CONFLICT (task_name) DO UPDATE SET
  schedule_expression = EXCLUDED.schedule_expression,
  config_data = EXCLUDED.config_data,
  updated_at = NOW();
