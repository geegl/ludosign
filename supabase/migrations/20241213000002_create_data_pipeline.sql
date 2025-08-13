-- Create enhanced data pipeline functions and triggers

-- Function to update movie categories based on TMDB data
CREATE OR REPLACE FUNCTION update_movie_categories()
RETURNS TRIGGER AS $$
BEGIN
  -- Auto-categorize movies based on release date and popularity
  IF NEW.release_date > CURRENT_DATE - INTERVAL '30 days' THEN
    NEW.category = 'now_playing';
  ELSIF NEW.release_date > CURRENT_DATE THEN
    NEW.category = 'upcoming';
  ELSIF NEW.popularity > 50 THEN
    NEW.category = 'popular';
  ELSIF NEW.vote_average > 7.5 THEN
    NEW.category = 'top_rated';
  ELSE
    NEW.category = 'general';
  END IF;
  
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for automatic movie categorization
DROP TRIGGER IF EXISTS trigger_update_movie_categories ON movies;
CREATE TRIGGER trigger_update_movie_categories
  BEFORE INSERT OR UPDATE ON movies
  FOR EACH ROW
  EXECUTE FUNCTION update_movie_categories();

-- Function to clean and validate movie data
CREATE OR REPLACE FUNCTION clean_movie_data()
RETURNS TRIGGER AS $$
BEGIN
  -- Clean title and overview
  NEW.title = TRIM(NEW.title);
  NEW.overview = TRIM(NEW.overview);
  
  -- Validate vote_average range
  IF NEW.vote_average < 0 OR NEW.vote_average > 10 THEN
    NEW.vote_average = NULL;
  END IF;
  
  -- Ensure popularity is positive
  IF NEW.popularity < 0 THEN
    NEW.popularity = 0;
  END IF;
  
  -- Set default values for missing data
  IF NEW.vote_count IS NULL THEN
    NEW.vote_count = 0;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for data cleaning
DROP TRIGGER IF EXISTS trigger_clean_movie_data ON movies;
CREATE TRIGGER trigger_clean_movie_data
  BEFORE INSERT OR UPDATE ON movies
  FOR EACH ROW
  EXECUTE FUNCTION clean_movie_data();

-- Create materialized view for movie statistics
CREATE MATERIALIZED VIEW IF NOT EXISTS movie_stats AS
SELECT 
  category,
  COUNT(*) as total_movies,
  AVG(vote_average) as avg_rating,
  AVG(popularity) as avg_popularity,
  MIN(release_date) as earliest_release,
  MAX(release_date) as latest_release
FROM movies 
WHERE vote_average IS NOT NULL
GROUP BY category;

-- Create index on materialized view
CREATE UNIQUE INDEX IF NOT EXISTS idx_movie_stats_category ON movie_stats(category);

-- Function to refresh movie statistics
CREATE OR REPLACE FUNCTION refresh_movie_stats()
RETURNS void AS $$
BEGIN
  REFRESH MATERIALIZED VIEW CONCURRENTLY movie_stats;
END;
$$ LANGUAGE plpgsql;

-- Add category column to movies table if it doesn't exist
ALTER TABLE movies ADD COLUMN IF NOT EXISTS category VARCHAR(50) DEFAULT 'general';
CREATE INDEX IF NOT EXISTS idx_movies_category ON movies(category);
