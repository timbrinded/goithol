import { getDb } from "./index";

/**
 * Run database migrations.
 * Reads the schema.sql file and executes it.
 * Safe to run multiple times due to IF NOT EXISTS clauses.
 */
export async function runMigrations(): Promise<void> {
	const db = getDb();

	// Read the schema file
	const schemaPath = new URL("./schema.sql", import.meta.url);
	const schema = await Bun.file(schemaPath).text();

	// Execute the schema
	db.exec(schema);

	console.log("Database migrations completed successfully");
}

/**
 * Check if the database has been initialized.
 */
export function isDatabaseInitialized(): boolean {
	const db = getDb();
	const result = db
		.query("SELECT name FROM sqlite_master WHERE type='table' AND name='users'")
		.get();
	return result !== null;
}

// Run migrations when this file is executed directly
if (import.meta.main) {
	await runMigrations();
}
