-- Create anonymous user for tasks without authentication
-- This user is used when no user authentication is provided

INSERT OR IGNORE INTO users (
  id, 
  username, 
  email, 
  password_hash, 
  daily_quota, 
  total_tasks_created, 
  created_at, 
  updated_at
) VALUES (
  'anonymous',
  'anonymous',
  'anonymous@example.com',
  'no-password',
  999,
  0,
  datetime('now'),
  datetime('now')
);
