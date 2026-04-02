import { sqliteTable, text, integer, index } from 'drizzle-orm/sqlite-core';

// Users Table
export const users = sqliteTable('users', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  username: text('username', { length: 50 }).notNull().unique(),
  email: text('email', { length: 255 }).notNull().unique(),
  passwordHash: text('password_hash', { length: 255 }).notNull(),
  dailyQuota: integer('daily_quota').notNull().default(5),
  totalTasksCreated: integer('total_tasks_created').notNull().default(0),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
}, (table) => ({
  emailIdx: index('idx_users_email').on(table.email),
}));

// Generation Tasks Table
export const generationTasks = sqliteTable('generation_tasks', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  theme: text('theme', { length: 200 }).notNull(),
  sceneCount: integer('scene_count').notNull().default(20),
  style: text('style', { length: 100 }).notNull().default('温馨卡通风格'),
  status: text('status', { length: 50 }).notNull().default('pending'),
  workflowStage: text('workflow_stage', { length: 50 }).notNull().default('story'),
  storyConfirmed: integer('story_confirmed', { mode: 'boolean' }).notNull().default(false),
  scenesConfirmed: integer('scenes_confirmed', { mode: 'boolean' }).notNull().default(false),
  progressPercentage: integer('progress_percentage').notNull().default(0),
  currentStep: text('current_step', { length: 50 }),
  storyContent: text('story_content'),
  storyWordCount: integer('story_word_count'),
  characterDescription: text('character_description'),
  styleDescription: text('style_description'),
  errorMessage: text('error_message'),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
  completedAt: integer('completed_at', { mode: 'timestamp' }),
}, (table) => ({
  userIdIdx: index('idx_tasks_user_id').on(table.userId),
  statusIdx: index('idx_tasks_status').on(table.status),
  createdAtIdx: index('idx_tasks_created_at').on(table.createdAt),
}));

// Scenes Table
export const scenes = sqliteTable('scenes', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  taskId: text('task_id').notNull().references(() => generationTasks.id, { onDelete: 'cascade' }),
  sceneNumber: integer('scene_number').notNull(),
  description: text('description').notNull(),
  characterAction: text('character_action'),
  focus: text('focus'),
  narrationText: text('narration_text').notNull(),
  isEdited: integer('is_edited', { mode: 'boolean' }).notNull().default(false),
  imageUrl: text('image_url'),
  jimengTaskId: text('jimeng_task_id', { length: 255 }),
  generationStatus: text('generation_status', { length: 50 }).notNull().default('pending'),
  retryCount: integer('retry_count').notNull().default(0),
  errorMessage: text('error_message'),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
}, (table) => ({
  taskIdIdx: index('idx_scenes_task_id').on(table.taskId),
  statusIdx: index('idx_scenes_status').on(table.generationStatus),
  taskSceneIdx: index('idx_scenes_task_scene').on(table.taskId, table.sceneNumber),
}));

// API Logs Table
export const apiLogs = sqliteTable('api_logs', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  taskId: text('task_id').references(() => generationTasks.id, { onDelete: 'set null' }),
  serviceName: text('service_name', { length: 50 }).notNull(),
  requestPayload: text('request_payload', { mode: 'json' }),
  responsePayload: text('response_payload', { mode: 'json' }),
  statusCode: integer('status_code'),
  errorMessage: text('error_message'),
  durationMs: integer('duration_ms'),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
}, (table) => ({
  taskIdIdx: index('idx_api_logs_task_id').on(table.taskId),
  serviceIdx: index('idx_api_logs_service').on(table.serviceName),
  createdAtIdx: index('idx_api_logs_created_at').on(table.createdAt),
}));

// Type exports for TypeScript
export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;

export type GenerationTask = typeof generationTasks.$inferSelect;
export type NewGenerationTask = typeof generationTasks.$inferInsert;

export type Scene = typeof scenes.$inferSelect;
export type NewScene = typeof scenes.$inferInsert;

export type ApiLog = typeof apiLogs.$inferSelect;
export type NewApiLog = typeof apiLogs.$inferInsert;
