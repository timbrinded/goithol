-- Goithol Timesheet Database Schema
-- Users synced from Clerk on first login

CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,              -- Clerk user ID
    email TEXT NOT NULL UNIQUE,
    first_name TEXT,
    last_name TEXT,
    is_admin INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Projects available for timesheet entries
CREATE TABLE IF NOT EXISTS projects (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    code TEXT NOT NULL UNIQUE,        -- Short code like "PROJ-A"
    is_active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Weekly timesheets (one per user per week)
CREATE TABLE IF NOT EXISTS timesheets (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id TEXT NOT NULL REFERENCES users(id),
    week_start TEXT NOT NULL,         -- ISO date string (Monday of the week)
    total_days REAL NOT NULL CHECK(total_days = 5.0),
    submitted_at TEXT NOT NULL DEFAULT (datetime('now')),
    UNIQUE(user_id, week_start)
);

-- Individual entries within a timesheet
CREATE TABLE IF NOT EXISTS timesheet_entries (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    timesheet_id INTEGER NOT NULL REFERENCES timesheets(id) ON DELETE CASCADE,
    project_id INTEGER REFERENCES projects(id),  -- NULL for holiday/sick
    days REAL NOT NULL CHECK(days >= 0.5 AND days <= 5.0),
    entry_type TEXT NOT NULL DEFAULT 'work' CHECK(entry_type IN ('work', 'holiday', 'sick'))
);

-- User preferences for sticky project selection
CREATE TABLE IF NOT EXISTS user_preferences (
    user_id TEXT PRIMARY KEY REFERENCES users(id),
    last_project_ids TEXT,            -- JSON array of last used project IDs
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Application settings (key-value store)
CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL,
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Indexes for common queries
CREATE INDEX IF NOT EXISTS idx_timesheets_user ON timesheets(user_id);
CREATE INDEX IF NOT EXISTS idx_timesheets_week ON timesheets(week_start);
CREATE INDEX IF NOT EXISTS idx_entries_timesheet ON timesheet_entries(timesheet_id);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);

-- Default settings
INSERT OR IGNORE INTO settings (key, value) VALUES
    ('future_weeks_allowed', '1');  -- How many weeks ahead users can submit

-- Seed some default projects (can be modified via admin)
INSERT OR IGNORE INTO projects (name, code) VALUES
    ('Internal - Admin', 'INTERNAL'),
    ('Holiday', 'HOLIDAY'),
    ('Sick Leave', 'SICK');
