import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, useRouter } from "@tanstack/react-router";
import { z } from "zod";
import { TimesheetForm } from "@/components/timesheet";
import type { EntryType } from "@/schemas/timesheet";
import { getCurrentUser } from "@/server/auth";
import {
	getUserPreferences,
	updateUserPreferences,
} from "@/server/preferences";
import { getProjects } from "@/server/projects";
import { getFutureWeeksAllowed } from "@/server/settings";
import {
	getCurrentWeekStart,
	getMissedWeeks,
	getTimesheetByWeek,
	hasTimesheetForWeek,
	submitTimesheet,
	updateTimesheet,
} from "@/server/timesheets";
import { syncCurrentUser } from "@/server/users";

interface TimesheetEntryData {
	projectId: number | null;
	days: number;
	entryType: EntryType;
}

// Search params for edit mode
const searchSchema = z.object({
	week: z.string().optional(),
	edit: z.coerce.number().optional(),
});

export const Route = createFileRoute("/timesheet")({
	validateSearch: searchSchema,

	// Extract search params for loader dependency tracking
	loaderDeps: ({ search }) => ({
		week: search.week,
		edit: search.edit,
	}),

	// Auth check - runs first, redirects if not authenticated
	beforeLoad: async () => {
		const user = await getCurrentUser();
		return { user };
	},

	// Data fetching - ALL run in PARALLEL after auth check
	loader: async ({ deps }) => {
		// Fire all requests in parallel
		const [
			projects,
			missedWeeks,
			preferences,
			currentWeekStart,
			futureWeeksAllowed,
		] = await Promise.all([
			getProjects(),
			getMissedWeeks(),
			getUserPreferences(),
			getCurrentWeekStart(),
			getFutureWeeksAllowed(),
		]);

		// Sync user to DB in background (fire-and-forget)
		syncCurrentUser();

		// Determine which week to use
		const targetWeek = deps.week ?? currentWeekStart ?? new Date().toISOString().split("T")[0];

		// Check if editing an existing timesheet
		let editingTimesheet = null;
		if (deps.edit && deps.week) {
			editingTimesheet = await getTimesheetByWeek({ data: { weekStart: deps.week } });
		}

		// Check for existing submission (only if not editing)
		const hasExistingSubmission = !editingTimesheet && targetWeek
			? await hasTimesheetForWeek({ data: { weekStart: targetWeek } })
			: false;

		return {
			projects: Array.isArray(projects) ? projects : [],
			missedWeeks: Array.isArray(missedWeeks) ? missedWeeks : [],
			preferences,
			currentWeekStart: targetWeek,
			hasExistingSubmission: hasExistingSubmission ?? false,
			futureWeeksAllowed: futureWeeksAllowed ?? 0,
			editingTimesheet,
			editTimesheetId: deps.edit ?? null,
		};
	},

	component: TimesheetPage,
});

function TimesheetPage() {
	const router = useRouter();
	const queryClient = useQueryClient();

	// Data already loaded by route loader - no waiting!
	const {
		projects,
		missedWeeks,
		preferences,
		currentWeekStart,
		hasExistingSubmission,
		futureWeeksAllowed,
		editingTimesheet,
		editTimesheetId,
	} = Route.useLoaderData();

	const isEditMode = !!editTimesheetId && !!editingTimesheet;

	// Submit mutation for new timesheets
	const submitMutation = useMutation({
		mutationFn: async (data: {
			weekStart: string;
			entries: TimesheetEntryData[];
		}) => {
			// Update preferences with the first work project used
			const workEntry = data.entries.find(
				(e) => e.entryType === "work" && e.projectId,
			);
			if (workEntry?.projectId) {
				await updateUserPreferences({
					data: { projectId: workEntry.projectId },
				});
			}

			// Submit the timesheet
			return submitTimesheet({ data });
		},
		onSuccess: () => {
			// Invalidate queries to refresh data
			queryClient.invalidateQueries({ queryKey: ["missedWeeks"] });
			queryClient.invalidateQueries({ queryKey: ["hasTimesheet"] });
			queryClient.invalidateQueries({ queryKey: ["userTimesheets"] });

			// Navigate to history
			router.navigate({ to: "/history" });
		},
	});

	// Update mutation for editing existing timesheets
	const updateMutation = useMutation({
		mutationFn: async (data: {
			weekStart: string;
			entries: TimesheetEntryData[];
		}) => {
			if (!editTimesheetId) throw new Error("No timesheet ID for update");

			// Update preferences with the first work project used
			const workEntry = data.entries.find(
				(e) => e.entryType === "work" && e.projectId,
			);
			if (workEntry?.projectId) {
				await updateUserPreferences({
					data: { projectId: workEntry.projectId },
				});
			}

			// Update the timesheet
			return updateTimesheet({
				data: { timesheetId: editTimesheetId, entries: data.entries },
			});
		},
		onSuccess: () => {
			// Invalidate queries to refresh data
			queryClient.invalidateQueries({ queryKey: ["userTimesheets"] });
			router.invalidate();

			// Navigate to history
			router.navigate({ to: "/history" });
		},
	});

	// Get default project from preferences (only for new timesheets)
	const defaultProjectId = isEditMode
		? null
		: (preferences?.lastProjectIds?.[0] ?? null);

	// Convert existing entries to form format
	const initialEntries = isEditMode && editingTimesheet?.entries
		? editingTimesheet.entries.map((e) => ({
				projectId: e.projectId,
				days: e.days,
				entryType: e.entryType,
			}))
		: undefined;

	return (
		<div className="max-w-4xl mx-auto p-6">
			<div className="mb-8">
				<h1 className="text-3xl font-bold">
					{isEditMode ? "Edit Timesheet" : "Submit Timesheet"}
				</h1>
				<p className="text-muted-foreground mt-1">
					{isEditMode
						? "Update your timesheet entries. Each week must total exactly 5 days."
						: "Record your time for the week. Each week must total exactly 5 days."}
				</p>
			</div>

			<TimesheetForm
				projects={projects}
				missedWeeks={isEditMode ? [] : missedWeeks}
				initialWeekStart={currentWeekStart}
				defaultProjectId={defaultProjectId}
				initialEntries={initialEntries}
				onSubmit={async (data) => {
					if (isEditMode) {
						await updateMutation.mutateAsync(data);
					} else {
						await submitMutation.mutateAsync(data);
					}
				}}
				existingSubmission={hasExistingSubmission}
				futureWeeksAllowed={futureWeeksAllowed}
				isEditMode={isEditMode}
			/>
		</div>
	);
}
