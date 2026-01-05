import { Database } from "bun:sqlite";

let db: Database | null = null;

/**
 * Get the singleton database instance.
 * Creates the database file if it doesn't exist.
 * Uses WAL mode for better concurrent read performance.
 */
export function getDb(): Database {
	if (!db) {
		db = new Database("msl-timesheets.db", { create: true, strict: true });
		// Enable WAL mode for better concurrent performance
		db.run("PRAGMA journal_mode = WAL");
		db.run("PRAGMA foreign_keys = ON");
	}
	return db;
}

/**
 * Close the database connection.
 * Useful for cleanup in tests or graceful shutdown.
 */
export function closeDb(): void {
	if (db) {
		db.close();
		db = null;
	}
}
