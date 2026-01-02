import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, useRouter } from "@tanstack/react-router";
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
	hasTimesheetForWeek,
	submitTimesheet,
} from "@/server/timesheets";
import { syncCurrentUser } from "@/server/users";

interface TimesheetEntryData {
	projectId: number | null;
	days: number;
	entryType: EntryType;
}

export const Route = createFileRoute("/timesheet")({
	// Auth check - runs first, redirects if not authenticated
	beforeLoad: async () => {
		const user = await getCurrentUser();
		return { user };
	},

	// Data fetching - ALL run in PARALLEL after auth check
	loader: async () => {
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

		// This depends on currentWeekStart, so sequential
		const hasExistingSubmission = currentWeekStart
			? await hasTimesheetForWeek({ data: { weekStart: currentWeekStart } })
			: false;

		return {
			projects: Array.isArray(projects) ? projects : [],
			missedWeeks: Array.isArray(missedWeeks) ? missedWeeks : [],
			preferences,
			currentWeekStart:
				currentWeekStart ?? new Date().toISOString().split("T")[0],
			hasExistingSubmission: hasExistingSubmission ?? false,
			futureWeeksAllowed: futureWeeksAllowed ?? 0,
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
	} = Route.useLoaderData();

	// Submit mutation (stays the same - mutations are different from queries)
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

	// Get default project from preferences
	const defaultProjectId = preferences?.lastProjectIds?.[0] ?? null;

	return (
		<div className="max-w-4xl mx-auto p-6">
			<div className="mb-8">
				<h1 className="text-3xl font-bold">Submit Timesheet</h1>
				<p className="text-muted-foreground mt-1">
					Record your time for the week. Each week must total exactly 5 days.
				</p>
			</div>

			<TimesheetForm
				projects={projects}
				missedWeeks={missedWeeks}
				initialWeekStart={currentWeekStart}
				defaultProjectId={defaultProjectId}
				onSubmit={async (data) => {
					await submitMutation.mutateAsync(data);
				}}
				existingSubmission={hasExistingSubmission}
				futureWeeksAllowed={futureWeeksAllowed}
			/>
		</div>
	);
}
