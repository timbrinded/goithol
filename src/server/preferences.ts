import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { getDb } from "@/db";
import type { UserPreferences } from "@/schemas/timesheet";
import { requireAuth, verifyAuth } from "./auth";

/**
 * Get current user's preferences (sticky project selections).
 */
export const getUserPreferences = createServerFn({ method: "GET" }).handler(
	async (): Promise<UserPreferences> => {
		const request = getRequest();
		const user = requireAuth(await verifyAuth(request));

		const db = getDb();
		const prefs = db
			.query(
				"SELECT user_id, last_project_ids FROM user_preferences WHERE user_id = ?",
			)
			.get(user.userId) as {
			user_id: string;
			last_project_ids: string | null;
		} | null;

		if (!prefs) {
			return {
				userId: user.userId,
				lastProjectIds: [],
			};
		}

		return {
			userId: prefs.user_id,
			lastProjectIds: prefs.last_project_ids
				? JSON.parse(prefs.last_project_ids)
				: [],
		};
	},
);

/**
 * Update user's last used project IDs (for sticky selection).
 * Stores up to 5 most recent project selections.
 */
export const updateUserPreferences = createServerFn({ method: "POST" })
	.inputValidator((data: unknown) => {
		const parsed = data as { projectId: number };
		if (!parsed.projectId) throw new Error("Project ID required");
		return parsed;
	})
	.handler(async ({ data }): Promise<UserPreferences> => {
		const request = getRequest();
		const user = requireAuth(await verifyAuth(request));

		const db = getDb();

		// Get current preferences
		const current = db
			.query("SELECT last_project_ids FROM user_preferences WHERE user_id = ?")
			.get(user.userId) as { last_project_ids: string | null } | null;

		let projectIds: number[] = current?.last_project_ids
			? JSON.parse(current.last_project_ids)
			: [];

		// Add new project to front, remove duplicates, limit to 5
		projectIds = [
			data.projectId,
			...projectIds.filter((id) => id !== data.projectId),
		].slice(0, 5);

		const projectIdsJson = JSON.stringify(projectIds);

		// Upsert preferences
		db.run(
			`INSERT INTO user_preferences (user_id, last_project_ids, updated_at)
			 VALUES (?, ?, datetime('now'))
			 ON CONFLICT(user_id) DO UPDATE SET
				 last_project_ids = excluded.last_project_ids,
				 updated_at = datetime('now')`,
			[user.userId, projectIdsJson],
		);

		return {
			userId: user.userId,
			lastProjectIds: projectIds,
		};
	});
