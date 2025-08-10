-- Add active column to clients table
-- This script adds the 'active' column to the existing clients table
-- and sets all existing clients to active by default

-- Add the active column with a default value of true
ALTER TABLE clients 
ADD COLUMN IF NOT EXISTS active BOOLEAN DEFAULT true;

-- Update any existing clients that might have NULL values to true
UPDATE clients 
SET active = true 
WHERE active IS NULL;

-- Add a comment to document the column
COMMENT ON COLUMN clients.active IS 'Indicates whether the client is active and should appear in dropdowns';

-- Optional: Create an index on the active column for better query performance
CREATE INDEX IF NOT EXISTS idx_clients_active ON clients(active);

-- Verify the changes
SELECT 
    column_name, 
    data_type, 
    is_nullable, 
    column_default
FROM information_schema.columns 
WHERE table_name = 'clients' 
AND column_name = 'active';

-- Show a sample of the updated data
SELECT id, name, active FROM clients LIMIT 5;
