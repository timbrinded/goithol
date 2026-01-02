import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { z } from "zod";
import { getDb } from "@/db";
import { requireAdmin, verifyAuth } from "./auth";

/**
 * Known setting keys and their types.
 */
export const SETTINGS = {
	FUTURE_WEEKS_ALLOWED: "future_weeks_allowed",
} as const;

/**
 * Get a setting value by key.
 * Returns the value as a string, or null if not found.
 * No auth required - settings are public read.
 */
export const getSetting = createServerFn({ method: "GET" })
	.inputValidator((input: unknown) => {
		const parsed = z.object({ key: z.string() }).parse(input);
		return parsed;
	})
	.handler(async ({ data }): Promise<string | null> => {
		const db = getDb();
		const row = db
			.query("SELECT value FROM settings WHERE key = ?")
			.get(data.key) as { value: string } | null;
		return row?.value ?? null;
	});

/**
 * Get the future weeks allowed setting as a number.
 * Convenience function for the most common setting.
 */
export const getFutureWeeksAllowed = createServerFn({ method: "GET" }).handler(
	async (): Promise<number> => {
		const db = getDb();
		const row = db
			.query("SELECT value FROM settings WHERE key = ?")
			.get(SETTINGS.FUTURE_WEEKS_ALLOWED) as { value: string } | null;
		return row?.value ? Number.parseInt(row.value, 10) : 1;
	},
);

/**
 * Update a setting value. Admin only.
 */
export const setSetting = createServerFn({ method: "POST" })
	.inputValidator((input: unknown) => {
		const parsed = z
			.object({
				key: z.string(),
				value: z.string(),
			})
			.parse(input);
		return parsed;
	})
	.handler(async ({ data }): Promise<{ key: string; value: string }> => {
		const request = getRequest();
		requireAdmin(await verifyAuth(request));

		const db = getDb();
		db.run(
			`INSERT INTO settings (key, value, updated_at)
			 VALUES (?, ?, datetime('now'))
			 ON CONFLICT(key) DO UPDATE SET
				 value = excluded.value,
				 updated_at = datetime('now')`,
			[data.key, data.value],
		);

		return { key: data.key, value: data.value };
	});

/**
 * Get all settings as a key-value map. Admin only.
 */
export const getAllSettings = createServerFn({ method: "GET" }).handler(
	async (): Promise<Record<string, string>> => {
		const request = getRequest();
		requireAdmin(await verifyAuth(request));

		const db = getDb();
		const rows = db.query("SELECT key, value FROM settings").all() as Array<{
			key: string;
			value: string;
		}>;

		return Object.fromEntries(rows.map((r) => [r.key, r.value]));
	},
);
