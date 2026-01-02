import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { getDb } from "@/db";
import { type AdminTimesheet, DateFilterSchema } from "@/schemas/timesheet";
import { requireAdmin, verifyAuth } from "./auth";

/**
 * Get the Monday of a given date's week.
 */
function getMonday(date: Date): Date {
	const d = new Date(date);
	const day = d.getDay();
	const diff = d.getDate() - day + (day === 0 ? -6 : 1);
	d.setDate(diff);
	d.setHours(0, 0, 0, 0);
	return d;
}

/**
 * Format date as ISO string (YYYY-MM-DD).
 */
function toISODateString(date: Date): string {
	return date.toISOString().split("T")[0];
}

/**
 * Get all timesheets (admin only).
 * Returns timesheets with user info and entries.
 */
export const getAllTimesheets = createServerFn({ method: "GET" })
	.inputValidator((data: unknown) => {
		if (data === undefined || data === null) return {};
		return DateFilterSchema.parse(data);
	})
	.handler(async ({ data }): Promise<AdminTimesheet[]> => {
		const request = getRequest();
		requireAdmin(await verifyAuth(request));

		const db = getDb();

		let query = `
			SELECT t.id, t.user_id as userId, t.week_start as weekStart,
			       t.total_days as totalDays, t.submitted_at as submittedAt,
			       u.email as userEmail, u.first_name as userFirstName,
			       u.last_name as userLastName
			FROM timesheets t
			JOIN users u ON t.user_id = u.id
			WHERE 1=1
		`;
		const params: (string | number)[] = [];

		if (data?.startDate) {
			query += " AND t.week_start >= ?";
			params.push(data.startDate);
		}
		if (data?.endDate) {
			query += " AND t.week_start <= ?";
			params.push(data.endDate);
		}

		query += " ORDER BY t.week_start DESC, u.last_name, u.first_name";

		const timesheets = db.query(query).all(...params) as Array<{
			id: number;
			userId: string;
			weekStart: string;
			totalDays: number;
			submittedAt: string;
			userEmail: string;
			userFirstName: string | null;
			userLastName: string | null;
		}>;

		// Get entries for each timesheet
		const result: AdminTimesheet[] = [];

		for (const ts of timesheets) {
			let entriesQuery = `
				SELECT e.id, e.project_id as projectId, p.name as projectName,
				       p.code as projectCode, e.days, e.entry_type as entryType
				FROM timesheet_entries e
				LEFT JOIN projects p ON e.project_id = p.id
				WHERE e.timesheet_id = ?
			`;
			const entryParams: (string | number)[] = [ts.id];

			if (data?.projectId) {
				entriesQuery += " AND e.project_id = ?";
				entryParams.push(data.projectId);
			}

			const entries = db.query(entriesQuery).all(...entryParams) as Array<{
				id: number;
				projectId: number | null;
				projectName: string | null;
				projectCode: string | null;
				days: number;
				entryType: "work" | "holiday" | "sick";
			}>;

			// Skip timesheets with no matching entries if filtering by project
			if (data?.projectId && entries.length === 0) {
				continue;
			}

			result.push({
				...ts,
				entries,
			});
		}

		return result;
	});

/**
 * Get project usage statistics (admin only).
 */
export const getProjectStats = createServerFn({ method: "GET" })
	.inputValidator((data: unknown) => {
		if (data === undefined || data === null) return {};
		return DateFilterSchema.parse(data);
	})
	.handler(
		async ({
			data,
		}): Promise<
			Array<{
				projectId: number;
				projectName: string;
				projectCode: string;
				totalDays: number;
				uniqueUsers: number;
			}>
		> => {
			const request = getRequest();
			requireAdmin(await verifyAuth(request));

			const db = getDb();

			let query = `
			SELECT p.id as projectId, p.name as projectName, p.code as projectCode,
			       COALESCE(SUM(e.days), 0) as totalDays,
			       COUNT(DISTINCT t.user_id) as uniqueUsers
			FROM projects p
			LEFT JOIN timesheet_entries e ON p.id = e.project_id
			LEFT JOIN timesheets t ON e.timesheet_id = t.id
		`;
			const params: (string | number)[] = [];
			const conditions: string[] = [];

			if (data?.startDate) {
				conditions.push("t.week_start >= ?");
				params.push(data.startDate);
			}
			if (data?.endDate) {
				conditions.push("t.week_start <= ?");
				params.push(data.endDate);
			}

			if (conditions.length > 0) {
				query += ` WHERE ${conditions.join(" AND ")}`;
			}

			query += " GROUP BY p.id ORDER BY totalDays DESC";

			return db.query(query).all(...params) as Array<{
				projectId: number;
				projectName: string;
				projectCode: string;
				totalDays: number;
				uniqueUsers: number;
			}>;
		},
	);

/**
 * Get users who have not submitted for a given week (admin only).
 */
export const getMissingTimesheets = createServerFn({ method: "GET" })
	.inputValidator((data: unknown) => {
		const parsed = data as { weekStart?: string };
		return { weekStart: parsed?.weekStart };
	})
	.handler(
		async ({
			data,
		}): Promise<
			Array<{
				id: string;
				email: string;
				firstName: string | null;
				lastName: string | null;
			}>
		> => {
			const request = getRequest();
			requireAdmin(await verifyAuth(request));

			const db = getDb();
			const weekStart =
				data.weekStart ?? toISODateString(getMonday(new Date()));

			return db
				.query(
					`SELECT u.id, u.email, u.first_name as firstName, u.last_name as lastName
				 FROM users u
				 WHERE NOT EXISTS (
					 SELECT 1 FROM timesheets t
					 WHERE t.user_id = u.id AND t.week_start = ?
				 )
				 ORDER BY u.last_name, u.first_name`,
				)
				.all(weekStart) as Array<{
				id: string;
				email: string;
				firstName: string | null;
				lastName: string | null;
			}>;
		},
	);

/**
 * Export timesheets as CSV data (admin only).
 * Returns array of objects that can be converted to CSV.
 */
export const exportTimesheetsCSV = createServerFn({ method: "GET" })
	.inputValidator((data: unknown) => {
		if (data === undefined || data === null) return {};
		return DateFilterSchema.parse(data);
	})
	.handler(
		async ({
			data,
		}): Promise<
			Array<{
				weekStart: string;
				userEmail: string;
				firstName: string | null;
				lastName: string | null;
				projectName: string | null;
				projectCode: string | null;
				days: number;
				entryType: string;
			}>
		> => {
			const request = getRequest();
			requireAdmin(await verifyAuth(request));

			const db = getDb();

			let query = `
			SELECT t.week_start as weekStart, u.email as userEmail,
			       u.first_name as firstName, u.last_name as lastName,
			       p.name as projectName, p.code as projectCode,
			       e.days, e.entry_type as entryType
			FROM timesheets t
			JOIN users u ON t.user_id = u.id
			JOIN timesheet_entries e ON t.id = e.timesheet_id
			LEFT JOIN projects p ON e.project_id = p.id
			WHERE 1=1
		`;
			const params: (string | number)[] = [];

			if (data?.startDate) {
				query += " AND t.week_start >= ?";
				params.push(data.startDate);
			}
			if (data?.endDate) {
				query += " AND t.week_start <= ?";
				params.push(data.endDate);
			}
			if (data?.projectId) {
				query += " AND e.project_id = ?";
				params.push(data.projectId);
			}

			query += " ORDER BY t.week_start, u.last_name, u.first_name";

			return db.query(query).all(...params) as Array<{
				weekStart: string;
				userEmail: string;
				firstName: string | null;
				lastName: string | null;
				projectName: string | null;
				projectCode: string | null;
				days: number;
				entryType: string;
			}>;
		},
	);

/**
 * Get all users (admin only).
 */
export const getAllUsers = createServerFn({ method: "GET" }).handler(
	async (): Promise<
		Array<{
			id: string;
			email: string;
			firstName: string | null;
			lastName: string | null;
			isAdmin: boolean;
			createdAt: string;
		}>
	> => {
		const request = getRequest();
		requireAdmin(await verifyAuth(request));

		const db = getDb();
		return db
			.query(
				`SELECT id, email, first_name as firstName, last_name as lastName,
				        is_admin as isAdmin, created_at as createdAt
				 FROM users
				 ORDER BY last_name, first_name`,
			)
			.all() as Array<{
			id: string;
			email: string;
			firstName: string | null;
			lastName: string | null;
			isAdmin: boolean;
			createdAt: string;
		}>;
	},
);

/**
 * Set a user's admin status (admin only).
 */
export const setUserAdmin = createServerFn({ method: "POST" })
	.inputValidator((data: unknown) => {
		const parsed = data as { userId: string; isAdmin: boolean };
		if (!parsed.userId || typeof parsed.isAdmin !== "boolean") {
			throw new Error("Invalid data");
		}
		return parsed;
	})
	.handler(async ({ data }): Promise<{ success: boolean }> => {
		const request = getRequest();
		requireAdmin(await verifyAuth(request));

		const db = getDb();
		db.run(
			"UPDATE users SET is_admin = ?, updated_at = datetime('now') WHERE id = ?",
			[data.isAdmin ? 1 : 0, data.userId],
		);

		return { success: true };
	});

/**
 * Get user totals by date range (admin only).
 */
export const getUserTotals = createServerFn({ method: "GET" })
	.inputValidator((data: unknown) => {
		if (data === undefined || data === null) return {};
		return DateFilterSchema.parse(data);
	})
	.handler(
		async ({
			data,
		}): Promise<
			Array<{
				userId: string;
				email: string;
				firstName: string | null;
				lastName: string | null;
				totalDays: number;
				timesheetCount: number;
			}>
		> => {
			const request = getRequest();
			requireAdmin(await verifyAuth(request));

			const db = getDb();

			let query = `
			SELECT u.id as userId, u.email, u.first_name as firstName,
			       u.last_name as lastName,
			       COALESCE(SUM(e.days), 0) as totalDays,
			       COUNT(DISTINCT t.id) as timesheetCount
			FROM users u
			LEFT JOIN timesheets t ON u.id = t.user_id
			LEFT JOIN timesheet_entries e ON t.id = e.timesheet_id
		`;
			const params: (string | number)[] = [];
			const conditions: string[] = [];

			if (data?.startDate) {
				conditions.push("(t.week_start >= ? OR t.week_start IS NULL)");
				params.push(data.startDate);
			}
			if (data?.endDate) {
				conditions.push("(t.week_start <= ? OR t.week_start IS NULL)");
				params.push(data.endDate);
			}

			if (conditions.length > 0) {
				query += ` WHERE ${conditions.join(" AND ")}`;
			}

			query += " GROUP BY u.id ORDER BY totalDays DESC, u.last_name, u.first_name";

			return db.query(query).all(...params) as Array<{
				userId: string;
				email: string;
				firstName: string | null;
				lastName: string | null;
				totalDays: number;
				timesheetCount: number;
			}>;
		},
	);

/**
 * Get user-by-project matrix data (admin only).
 * Returns structured data for a matrix view.
 */
export const getTimesheetMatrix = createServerFn({ method: "GET" })
	.inputValidator((data: unknown) => {
		if (data === undefined || data === null) return {};
		return DateFilterSchema.parse(data);
	})
	.handler(
		async ({
			data,
		}): Promise<{
			users: Array<{
				id: string;
				email: string;
				firstName: string | null;
				lastName: string | null;
			}>;
			projects: Array<{
				id: number;
				name: string;
				code: string;
			}>;
			matrix: Record<string, Record<number, number>>;
			userTotals: Record<string, number>;
			projectTotals: Record<number, number>;
		}> => {
			const request = getRequest();
			requireAdmin(await verifyAuth(request));

			const db = getDb();

			// Get users who have submitted timesheets in range
			let usersQuery = `
			SELECT DISTINCT u.id, u.email, u.first_name as firstName, u.last_name as lastName
			FROM users u
			JOIN timesheets t ON u.id = t.user_id
		`;
			const usersParams: (string | number)[] = [];
			const usersConditions: string[] = [];

			if (data?.startDate) {
				usersConditions.push("t.week_start >= ?");
				usersParams.push(data.startDate);
			}
			if (data?.endDate) {
				usersConditions.push("t.week_start <= ?");
				usersParams.push(data.endDate);
			}

			if (usersConditions.length > 0) {
				usersQuery += ` WHERE ${usersConditions.join(" AND ")}`;
			}
			usersQuery += " ORDER BY u.last_name, u.first_name";

			const users = db.query(usersQuery).all(...usersParams) as Array<{
				id: string;
				email: string;
				firstName: string | null;
				lastName: string | null;
			}>;

			// Get projects that have been used in range
			let projectsQuery = `
			SELECT DISTINCT p.id, p.name, p.code
			FROM projects p
			JOIN timesheet_entries e ON p.id = e.project_id
			JOIN timesheets t ON e.timesheet_id = t.id
		`;
			const projectsParams: (string | number)[] = [];
			const projectsConditions: string[] = [];

			if (data?.startDate) {
				projectsConditions.push("t.week_start >= ?");
				projectsParams.push(data.startDate);
			}
			if (data?.endDate) {
				projectsConditions.push("t.week_start <= ?");
				projectsParams.push(data.endDate);
			}

			if (projectsConditions.length > 0) {
				projectsQuery += ` WHERE ${projectsConditions.join(" AND ")}`;
			}
			projectsQuery += " ORDER BY p.name";

			const projects = db.query(projectsQuery).all(...projectsParams) as Array<{
				id: number;
				name: string;
				code: string;
			}>;

			// Get the matrix data: days per user per project
			let matrixQuery = `
			SELECT t.user_id as userId, e.project_id as projectId, SUM(e.days) as totalDays
			FROM timesheet_entries e
			JOIN timesheets t ON e.timesheet_id = t.id
		`;
			const matrixParams: (string | number)[] = [];
			const matrixConditions: string[] = ["e.project_id IS NOT NULL"];

			if (data?.startDate) {
				matrixConditions.push("t.week_start >= ?");
				matrixParams.push(data.startDate);
			}
			if (data?.endDate) {
				matrixConditions.push("t.week_start <= ?");
				matrixParams.push(data.endDate);
			}

			matrixQuery += ` WHERE ${matrixConditions.join(" AND ")}`;
			matrixQuery += " GROUP BY t.user_id, e.project_id";

			const matrixData = db.query(matrixQuery).all(...matrixParams) as Array<{
				userId: string;
				projectId: number;
				totalDays: number;
			}>;

			// Build matrix object: { userId: { projectId: days } }
			const matrix: Record<string, Record<number, number>> = {};
			const userTotals: Record<string, number> = {};
			const projectTotals: Record<number, number> = {};

			for (const row of matrixData) {
				if (!matrix[row.userId]) {
					matrix[row.userId] = {};
				}
				matrix[row.userId][row.projectId] = row.totalDays;

				userTotals[row.userId] = (userTotals[row.userId] ?? 0) + row.totalDays;
				projectTotals[row.projectId] =
					(projectTotals[row.projectId] ?? 0) + row.totalDays;
			}

			return { users, projects, matrix, userTotals, projectTotals };
		},
	);

/**
 * Get dashboard summary stats (admin only).
 */
export const getDashboardStats = createServerFn({ method: "GET" }).handler(
	async (): Promise<{
		totalUsers: number;
		totalTimesheets: number;
		missingThisWeek: number;
		topProjects: Array<{ name: string; totalDays: number }>;
	}> => {
		const request = getRequest();
		requireAdmin(await verifyAuth(request));

		const db = getDb();
		const currentWeek = toISODateString(getMonday(new Date()));

		const totalUsers = (
			db.query("SELECT COUNT(*) as count FROM users").get() as { count: number }
		).count;

		const totalTimesheets = (
			db.query("SELECT COUNT(*) as count FROM timesheets").get() as {
				count: number;
			}
		).count;

		const missingThisWeek = (
			db
				.query(
					`SELECT COUNT(*) as count FROM users u
				 WHERE NOT EXISTS (
					 SELECT 1 FROM timesheets t WHERE t.user_id = u.id AND t.week_start = ?
				 )`,
				)
				.get(currentWeek) as { count: number }
		).count;

		const topProjects = db
			.query(
				`SELECT p.name, SUM(e.days) as totalDays
			 FROM projects p
			 JOIN timesheet_entries e ON p.id = e.project_id
			 GROUP BY p.id
			 ORDER BY totalDays DESC
			 LIMIT 5`,
			)
			.all() as Array<{ name: string; totalDays: number }>;

		return {
			totalUsers,
			totalTimesheets,
			missingThisWeek,
			topProjects,
		};
	},
);
