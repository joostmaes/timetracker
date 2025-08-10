-- Add active column to projects table
-- This script adds the 'active' column to the existing projects table
-- and sets all existing projects to active by default

-- Add the active column with a default value of true
ALTER TABLE projects 
ADD COLUMN IF NOT EXISTS active BOOLEAN DEFAULT true;

-- Update any existing projects that might have NULL values to true
UPDATE projects 
SET active = true 
WHERE active IS NULL;

-- Add a comment to document the column
COMMENT ON COLUMN projects.active IS 'Indicates whether the project is active and should appear in dropdowns';

-- Optional: Create an index on the active column for better query performance
CREATE INDEX IF NOT EXISTS idx_projects_active ON projects(active);

-- Verify the changes
SELECT 
    column_name, 
    data_type, 
    is_nullable, 
    column_default
FROM information_schema.columns 
WHERE table_name = 'projects' 
AND column_name = 'active';

-- Show a sample of the updated data
SELECT id, name, active FROM projects LIMIT 5;
