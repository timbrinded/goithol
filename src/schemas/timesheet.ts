import { z } from "zod";

// Entry types for timesheet line items
export const EntryTypeSchema = z.enum(["work", "holiday", "sick"]);
export type EntryType = z.infer<typeof EntryTypeSchema>;

// Single timesheet entry (one project allocation)
export const TimesheetEntrySchema = z.object({
	projectId: z.number().int().positive().nullable(), // NULL for holiday/sick
	days: z
		.number()
		.min(0.5, "Minimum allocation is 0.5 days")
		.max(5, "Maximum allocation is 5 days")
		.multipleOf(0.5, "Days must be in 0.5 increments"),
	entryType: EntryTypeSchema.default("work"),
});
export type TimesheetEntry = z.infer<typeof TimesheetEntrySchema>;

// Full timesheet submission (multiple entries for a week)
export const TimesheetSubmissionSchema = z
	.object({
		weekStart: z
			.string()
			.regex(
				/^\d{4}-\d{2}-\d{2}$/,
				"Week start must be ISO date format (YYYY-MM-DD)",
			),
		entries: z
			.array(TimesheetEntrySchema)
			.min(1, "At least one entry is required"),
	})
	.refine(
		(data) => {
			const total = data.entries.reduce((sum, entry) => sum + entry.days, 0);
			return Math.abs(total - 5.0) < 0.001; // Float comparison tolerance
		},
		{ message: "Total days must equal exactly 5.0", path: ["entries"] },
	);
export type TimesheetSubmission = z.infer<typeof TimesheetSubmissionSchema>;

// Project schema
export const ProjectSchema = z.object({
	id: z.number().int().positive(),
	name: z.string().min(1, "Project name is required"),
	code: z.string().min(1).max(20, "Code must be 20 characters or less"),
	isActive: z.boolean().default(true),
});
export type Project = z.infer<typeof ProjectSchema>;

// Create project input
export const CreateProjectSchema = ProjectSchema.omit({
	id: true,
	isActive: true,
});
export type CreateProject = z.infer<typeof CreateProjectSchema>;

// User schema (from Clerk sync)
export const UserSchema = z.object({
	id: z.string(),
	email: z.string().email(),
	firstName: z.string().nullable(),
	lastName: z.string().nullable(),
	isAdmin: z.boolean().default(false),
});
export type User = z.infer<typeof UserSchema>;

// User preferences schema
export const UserPreferencesSchema = z.object({
	userId: z.string(),
	lastProjectIds: z.array(z.number().int().positive()).default([]),
});
export type UserPreferences = z.infer<typeof UserPreferencesSchema>;

// Timesheet with entries (for display)
export const TimesheetWithEntriesSchema = z.object({
	id: z.number().int().positive(),
	userId: z.string(),
	weekStart: z.string(),
	totalDays: z.number(),
	submittedAt: z.string(),
	entries: z.array(
		z.object({
			id: z.number().int().positive(),
			projectId: z.number().int().positive().nullable(),
			projectName: z.string().nullable(),
			projectCode: z.string().nullable(),
			days: z.number(),
			entryType: EntryTypeSchema,
		}),
	),
});
export type TimesheetWithEntries = z.infer<typeof TimesheetWithEntriesSchema>;

// Admin timesheet view (includes user info)
export const AdminTimesheetSchema = TimesheetWithEntriesSchema.extend({
	userEmail: z.string().email(),
	userFirstName: z.string().nullable(),
	userLastName: z.string().nullable(),
});
export type AdminTimesheet = z.infer<typeof AdminTimesheetSchema>;

// Date filter for exports
export const DateFilterSchema = z.object({
	startDate: z
		.string()
		.regex(/^\d{4}-\d{2}-\d{2}$/)
		.optional(),
	endDate: z
		.string()
		.regex(/^\d{4}-\d{2}-\d{2}$/)
		.optional(),
	projectId: z.number().int().positive().optional(),
});
export type DateFilter = z.infer<typeof DateFilterSchema>;
