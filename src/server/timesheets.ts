import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { getDb } from "@/db";
import {
	TimesheetSubmissionSchema,
	type TimesheetWithEntries,
} from "@/schemas/timesheet";
import { requireAuth, verifyAuth } from "./auth";

/**
 * Get the Monday of a given date's week.
 */
function getMonday(date: Date): Date {
	const d = new Date(date);
	const day = d.getDay();
	const diff = d.getDate() - day + (day === 0 ? -6 : 1); // Adjust when day is Sunday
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
 * Get the current user's timesheets.
 */
export const getUserTimesheets = createServerFn({ method: "GET" }).handler(
	async (): Promise<TimesheetWithEntries[]> => {
		const request = getRequest();
		const user = requireAuth(await verifyAuth(request));

		const db = getDb();

		// Get all timesheets for this user
		const timesheets = db
			.query(
				`SELECT id, user_id as userId, week_start as weekStart,
				        total_days as totalDays, submitted_at as submittedAt
				 FROM timesheets
				 WHERE user_id = ?
				 ORDER BY week_start DESC`,
			)
			.all(user.userId) as Array<{
			id: number;
			userId: string;
			weekStart: string;
			totalDays: number;
			submittedAt: string;
		}>;

		// Get entries for each timesheet
		const result: TimesheetWithEntries[] = [];

		for (const ts of timesheets) {
			const entries = db
				.query(
					`SELECT e.id, e.project_id as projectId, p.name as projectName,
					        p.code as projectCode, e.days, e.entry_type as entryType
					 FROM timesheet_entries e
					 LEFT JOIN projects p ON e.project_id = p.id
					 WHERE e.timesheet_id = ?`,
				)
				.all(ts.id) as Array<{
				id: number;
				projectId: number | null;
				projectName: string | null;
				projectCode: string | null;
				days: number;
				entryType: "work" | "holiday" | "sick";
			}>;

			result.push({
				...ts,
				entries,
			});
		}

		return result;
	},
);

/**
 * Get a specific timesheet by week.
 */
export const getTimesheetByWeek = createServerFn({ method: "GET" })
	.inputValidator((data: unknown) => {
		const parsed = data as { weekStart: string };
		if (!parsed.weekStart?.match(/^\d{4}-\d{2}-\d{2}$/)) {
			throw new Error("Invalid week start date");
		}
		return parsed;
	})
	.handler(async ({ data }): Promise<TimesheetWithEntries | null> => {
		const request = getRequest();
		const user = requireAuth(await verifyAuth(request));

		const db = getDb();

		const timesheet = db
			.query(
				`SELECT id, user_id as userId, week_start as weekStart,
				        total_days as totalDays, submitted_at as submittedAt
				 FROM timesheets
				 WHERE user_id = ? AND week_start = ?`,
			)
			.get(user.userId, data.weekStart) as {
			id: number;
			userId: string;
			weekStart: string;
			totalDays: number;
			submittedAt: string;
		} | null;

		if (!timesheet) {
			return null;
		}

		const entries = db
			.query(
				`SELECT e.id, e.project_id as projectId, p.name as projectName,
				        p.code as projectCode, e.days, e.entry_type as entryType
				 FROM timesheet_entries e
				 LEFT JOIN projects p ON e.project_id = p.id
				 WHERE e.timesheet_id = ?`,
			)
			.all(timesheet.id) as Array<{
			id: number;
			projectId: number | null;
			projectName: string | null;
			projectCode: string | null;
			days: number;
			entryType: "work" | "holiday" | "sick";
		}>;

		return {
			...timesheet,
			entries,
		};
	});

/**
 * Submit a new timesheet.
 * Validates that total days = 5, prevents duplicate submissions,
 * and ensures week is within allowed future window.
 */
export const submitTimesheet = createServerFn({ method: "POST" })
	.inputValidator((data: unknown) => TimesheetSubmissionSchema.parse(data))
	.handler(
		async ({ data }): Promise<{ success: boolean; timesheetId: number }> => {
			const request = getRequest();
			const user = requireAuth(await verifyAuth(request));

			const db = getDb();

			// Validate future week is within allowed window
			const futureWeeksSetting = db
				.query("SELECT value FROM settings WHERE key = ?")
				.get("future_weeks_allowed") as { value: string } | null;
			const futureWeeksAllowed = futureWeeksSetting?.value
				? Number.parseInt(futureWeeksSetting.value, 10)
				: 1;

			const currentMonday = getMonday(new Date());
			const maxAllowedMonday = new Date(currentMonday);
			maxAllowedMonday.setDate(
				maxAllowedMonday.getDate() + futureWeeksAllowed * 7,
			);

			const submittedWeek = new Date(data.weekStart);
			if (submittedWeek > maxAllowedMonday) {
				throw new Response(
					`Cannot submit timesheet more than ${futureWeeksAllowed} week(s) in advance`,
					{ status: 400 },
				);
			}

			// Check for existing submission
			const existing = db
				.query("SELECT id FROM timesheets WHERE user_id = ? AND week_start = ?")
				.get(user.userId, data.weekStart);

			if (existing) {
				throw new Response("Timesheet already submitted for this week", {
					status: 400,
				});
			}

			// Calculate total days
			const totalDays = data.entries.reduce(
				(sum, entry) => sum + entry.days,
				0,
			);

			// Insert timesheet
			const result = db.run(
				"INSERT INTO timesheets (user_id, week_start, total_days) VALUES (?, ?, ?)",
				[user.userId, data.weekStart, totalDays],
			);

			const timesheetId = Number(result.lastInsertRowid);

			// Insert entries
			for (const entry of data.entries) {
				db.run(
					"INSERT INTO timesheet_entries (timesheet_id, project_id, days, entry_type) VALUES (?, ?, ?, ?)",
					[timesheetId, entry.projectId, entry.days, entry.entryType],
				);
			}

			return { success: true, timesheetId };
		},
	);

/**
 * Get weeks the current user has missed submitting.
 * Returns list of Monday dates (ISO format) that are missing.
 */
export const getMissedWeeks = createServerFn({ method: "GET" }).handler(
	async (): Promise<string[]> => {
		const request = getRequest();
		const user = requireAuth(await verifyAuth(request));

		const db = getDb();

		// Get user's creation date (or use start of year as fallback)
		const userRecord = db
			.query("SELECT created_at FROM users WHERE id = ?")
			.get(user.userId) as {
			created_at: string;
		} | null;

		const startDate = userRecord?.created_at
			? new Date(userRecord.created_at)
			: new Date(new Date().getFullYear(), 0, 1);

		// Get all submitted weeks
		const submitted = db
			.query("SELECT week_start FROM timesheets WHERE user_id = ?")
			.all(user.userId) as Array<{ week_start: string }>;

		const submittedWeeks = new Set(submitted.map((s) => s.week_start));

		// Calculate missing weeks
		const missed: string[] = [];
		const today = new Date();
		const currentMonday = getMonday(today);

		const checkDate = getMonday(startDate);

		while (checkDate < currentMonday) {
			const weekStr = toISODateString(checkDate);
			if (!submittedWeeks.has(weekStr)) {
				missed.push(weekStr);
			}
			checkDate.setDate(checkDate.getDate() + 7);
		}

		return missed;
	},
);

/**
 * Check if a timesheet exists for a given week.
 */
export const hasTimesheetForWeek = createServerFn({ method: "GET" })
	.inputValidator((data: unknown) => {
		const parsed = data as { weekStart: string };
		if (!parsed.weekStart?.match(/^\d{4}-\d{2}-\d{2}$/)) {
			throw new Error("Invalid week start date");
		}
		return parsed;
	})
	.handler(async ({ data }): Promise<boolean> => {
		const request = getRequest();
		const user = requireAuth(await verifyAuth(request));

		const db = getDb();
		const existing = db
			.query("SELECT id FROM timesheets WHERE user_id = ? AND week_start = ?")
			.get(user.userId, data.weekStart);

		return existing !== null;
	});

/**
 * Get the current week's Monday as ISO string.
 */
export const getCurrentWeekStart = createServerFn({ method: "GET" }).handler(
	async (): Promise<string> => {
		return toISODateString(getMonday(new Date()));
	},
);
