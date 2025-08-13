-- Add new columns for enhanced article management
ALTER TABLE articles ADD COLUMN IF NOT EXISTS featured_image VARCHAR(500);
ALTER TABLE articles ADD COLUMN IF NOT EXISTS template_type VARCHAR(100) DEFAULT 'comprehensive_review';
ALTER TABLE articles ADD COLUMN IF NOT EXISTS related_topics TEXT[];
ALTER TABLE articles ADD COLUMN IF NOT EXISTS social_shares INTEGER DEFAULT 0;
ALTER TABLE articles ADD COLUMN IF NOT EXISTS view_count INTEGER DEFAULT 0;
ALTER TABLE articles ADD COLUMN IF NOT EXISTS last_updated_seo TIMESTAMP WITH TIME ZONE;

-- Create indexes for new columns
CREATE INDEX IF NOT EXISTS idx_articles_template_type ON articles(template_type);
CREATE INDEX IF NOT EXISTS idx_articles_seo_score ON articles(seo_score);
CREATE INDEX IF NOT EXISTS idx_articles_view_count ON articles(view_count);
CREATE INDEX IF NOT EXISTS idx_articles_featured_image ON articles(featured_image);

-- Create function to update article statistics
CREATE OR REPLACE FUNCTION update_article_stats()
RETURNS TRIGGER AS $$
BEGIN
  -- Update word count if content changed
  IF TG_OP = 'UPDATE' AND OLD.content != NEW.content THEN
    NEW.word_count = array_length(string_to_array(strip_tags(NEW.content), ' '), 1);
    NEW.reading_time = GREATEST(1, ROUND(NEW.word_count / 200.0));
    NEW.last_updated_seo = NOW();
  END IF;
  
  -- Set reading time on insert
  IF TG_OP = 'INSERT' THEN
    NEW.word_count = COALESCE(NEW.word_count, array_length(string_to_array(strip_tags(NEW.content), ' '), 1));
    NEW.reading_time = GREATEST(1, ROUND(NEW.word_count / 200.0));
  END IF;
  
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for article statistics
DROP TRIGGER IF EXISTS trigger_update_article_stats ON articles;
CREATE TRIGGER trigger_update_article_stats
  BEFORE INSERT OR UPDATE ON articles
  FOR EACH ROW
  EXECUTE FUNCTION update_article_stats();

-- Create function to strip HTML tags (simple version)
CREATE OR REPLACE FUNCTION strip_tags(input_text TEXT)
RETURNS TEXT AS $$
BEGIN
  RETURN regexp_replace(input_text, '<[^>]*>', '', 'g');
END;
$$ LANGUAGE plpgsql;

-- Create materialized view for article analytics
CREATE MATERIALIZED VIEW IF NOT EXISTS article_analytics AS
SELECT 
  template_type,
  COUNT(*) as total_articles,
  AVG(seo_score) as avg_seo_score,
  AVG(word_count) as avg_word_count,
  AVG(reading_time) as avg_reading_time,
  SUM(view_count) as total_views,
  MAX(published_at) as latest_published
FROM articles 
WHERE status = 'published'
GROUP BY template_type;

-- Create unique index on materialized view
CREATE UNIQUE INDEX IF NOT EXISTS idx_article_analytics_template ON article_analytics(template_type);
