-- Add workflow stage fields to generation_tasks
ALTER TABLE generation_tasks ADD COLUMN workflow_stage TEXT NOT NULL DEFAULT 'story';
ALTER TABLE generation_tasks ADD COLUMN story_confirmed INTEGER NOT NULL DEFAULT 0;
ALTER TABLE generation_tasks ADD COLUMN scenes_confirmed INTEGER NOT NULL DEFAULT 0;

-- Add is_edited field to scenes
ALTER TABLE scenes ADD COLUMN is_edited INTEGER NOT NULL DEFAULT 0;
