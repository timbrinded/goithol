import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, useRouter } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { TimesheetForm } from "@/components/timesheet";
import type { EntryType } from "@/schemas/timesheet";
import {
	getUserPreferences,
	updateUserPreferences,
} from "@/server/preferences";
import { getProjects } from "@/server/projects";
import {
	getCurrentWeekStart,
	getMissedWeeks,
	hasTimesheetForWeek,
	submitTimesheet,
} from "@/server/timesheets";
import { syncCurrentUser } from "@/server/users";

export const Route = createFileRoute("/timesheet")({
	component: TimesheetPage,
});

interface TimesheetEntryData {
	projectId: number | null;
	days: number;
	entryType: EntryType;
}

function TimesheetPage() {
	const router = useRouter();
	const queryClient = useQueryClient();

	// Sync user on first load - errors thrown to boundary automatically
	const { data: user, isLoading: userLoading } = useQuery({
		queryKey: ["currentUser"],
		queryFn: () => syncCurrentUser(),
	});

	// Get current week start
	const { data: currentWeekStart } = useQuery({
		queryKey: ["currentWeekStart"],
		queryFn: () => getCurrentWeekStart(),
	});

	// Get projects - use select to ensure array
	const { data: projects = [], isLoading: projectsLoading } = useQuery({
		queryKey: ["projects"],
		queryFn: () => getProjects(),
		select: (data) => (Array.isArray(data) ? data : []),
		enabled: !!user,
	});

	// Get missed weeks - use select to ensure array
	const { data: missedWeeks = [], isLoading: missedLoading } = useQuery({
		queryKey: ["missedWeeks"],
		queryFn: () => getMissedWeeks(),
		select: (data) => (Array.isArray(data) ? data : []),
		enabled: !!user,
	});

	// Get user preferences (for sticky project selection)
	const { data: preferences } = useQuery({
		queryKey: ["userPreferences"],
		queryFn: () => getUserPreferences(),
		enabled: !!user,
	});

	// Check if current week already has a submission
	const { data: hasExistingSubmission = false } = useQuery({
		queryKey: ["hasTimesheet", currentWeekStart],
		queryFn: () =>
			hasTimesheetForWeek({ data: { weekStart: currentWeekStart! } }),
		enabled: !!currentWeekStart && !!user,
	});

	// Submit mutation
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

	const isLoading = userLoading || projectsLoading || missedLoading;

	if (isLoading) {
		return (
			<div className="flex items-center justify-center min-h-[400px]">
				<Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
			</div>
		);
	}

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
				initialWeekStart={
					currentWeekStart ?? new Date().toISOString().split("T")[0]
				}
				defaultProjectId={defaultProjectId}
				onSubmit={async (data) => {
					await submitMutation.mutateAsync(data);
				}}
				existingSubmission={hasExistingSubmission}
			/>
		</div>
	);
}
