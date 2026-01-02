import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { getDb } from "@/db";
import { type AuthUser, requireAuth, verifyAuth } from "./auth";

/**
 * Sync the current Clerk user to the local database.
 * Called on first authenticated action to ensure user exists in DB.
 * Returns the synced user data.
 */
export const syncCurrentUser = createServerFn({ method: "POST" }).handler(
	async (): Promise<AuthUser> => {
		const request = getRequest();
		const user = requireAuth(await verifyAuth(request));
		const db = getDb();

		// Upsert user into database
		db.run(
			`INSERT INTO users (id, email, first_name, last_name, is_admin, updated_at)
			 VALUES (?, ?, ?, ?, ?, datetime('now'))
			 ON CONFLICT(id) DO UPDATE SET
				 email = excluded.email,
				 first_name = excluded.first_name,
				 last_name = excluded.last_name,
				 is_admin = excluded.is_admin,
				 updated_at = datetime('now')`,
			[
				user.userId,
				user.email,
				user.firstName,
				user.lastName,
				user.isAdmin ? 1 : 0,
			],
		);

		return user;
	},
);

/**
 * Get all users (admin only).
 */
export const getAllUsers = createServerFn({ method: "GET" }).handler(
	async () => {
		const request = getRequest();
		const user = requireAuth(await verifyAuth(request));

		if (!user.isAdmin) {
			throw new Response("Forbidden", { status: 403 });
		}

		const db = getDb();
		const users = db
			.query(
				`SELECT id, email, first_name as firstName, last_name as lastName,
			        is_admin as isAdmin, created_at as createdAt
			 FROM users
			 ORDER BY last_name, first_name`,
			)
			.all();

		return users.map((u) => ({
			...(u as Record<string, unknown>),
			isAdmin: Boolean((u as Record<string, unknown>).isAdmin),
		}));
	},
);
