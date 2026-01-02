import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import {
	Briefcase,
	Calendar,
	CalendarDays,
	Loader2,
	ThermometerSun,
} from "lucide-react";
import type { EntryType, TimesheetWithEntries } from "@/schemas/timesheet";
import { getUserTimesheets } from "@/server/timesheets";
import { syncCurrentUser } from "@/server/users";

export const Route = createFileRoute("/history")({
	component: HistoryPage,
});

function formatWeekRange(weekStart: string): string {
	const start = new Date(weekStart);
	const end = new Date(start);
	end.setDate(end.getDate() + 4);

	return `${start.toLocaleDateString("en-GB", { day: "numeric", month: "short" })} - ${end.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}`;
}

function getEntryTypeIcon(type: EntryType) {
	switch (type) {
		case "work":
			return <Briefcase className="h-4 w-4" />;
		case "holiday":
			return <CalendarDays className="h-4 w-4" />;
		case "sick":
			return <ThermometerSun className="h-4 w-4" />;
	}
}

function getEntryTypeColor(type: EntryType) {
	switch (type) {
		case "work":
			return "bg-blue-100 text-blue-700";
		case "holiday":
			return "bg-green-100 text-green-700";
		case "sick":
			return "bg-yellow-100 text-yellow-700";
	}
}

function TimesheetCard({ timesheet }: { timesheet: TimesheetWithEntries }) {
	const entries = Array.isArray(timesheet.entries) ? timesheet.entries : [];

	return (
		<div className="border rounded-lg p-4 bg-card">
			<div className="flex items-center justify-between mb-3">
				<div className="flex items-center gap-2">
					<Calendar className="h-5 w-5 text-muted-foreground" />
					<span className="font-semibold">
						{formatWeekRange(timesheet.weekStart)}
					</span>
				</div>
				<span className="text-sm text-muted-foreground">
					Submitted{" "}
					{new Date(timesheet.submittedAt).toLocaleDateString("en-GB")}
				</span>
			</div>

			<div className="space-y-2">
				{entries.map((entry) => (
					<div
						key={entry.id}
						className="flex items-center justify-between py-2 px-3 rounded bg-muted/50"
					>
						<div className="flex items-center gap-3">
							<span
								className={`flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium ${getEntryTypeColor(entry.entryType)}`}
							>
								{getEntryTypeIcon(entry.entryType)}
								{entry.entryType}
							</span>
							<span>
								{entry.entryType === "work"
									? (entry.projectName ?? "Unknown project")
									: entry.entryType === "holiday"
										? "Holiday"
										: "Sick Leave"}
							</span>
							{entry.projectCode && (
								<span className="text-xs text-muted-foreground font-mono">
									({entry.projectCode})
								</span>
							)}
						</div>
						<span className="font-semibold">{entry.days} days</span>
					</div>
				))}
			</div>

			<div className="mt-3 pt-3 border-t flex justify-between items-center">
				<span className="text-sm text-muted-foreground">Total</span>
				<span className="font-bold">{timesheet.totalDays} days</span>
			</div>
		</div>
	);
}

function HistoryPage() {
	// Sync user on first load - errors thrown to boundary automatically
	const { data: user, isLoading: userLoading } = useQuery({
		queryKey: ["currentUser"],
		queryFn: () => syncCurrentUser(),
	});

	// Get user's timesheets - use select to ensure array
	const { data: timesheets = [], isLoading: timesheetsLoading } = useQuery({
		queryKey: ["userTimesheets"],
		queryFn: () => getUserTimesheets(),
		select: (data) => (Array.isArray(data) ? data : []),
		enabled: !!user,
	});

	const isLoading = userLoading || timesheetsLoading;

	if (isLoading) {
		return (
			<div className="flex items-center justify-center min-h-[400px]">
				<Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
			</div>
		);
	}

	return (
		<div className="max-w-4xl mx-auto p-6">
			<div className="mb-8">
				<h1 className="text-3xl font-bold">My Timesheet History</h1>
				<p className="text-muted-foreground mt-1">
					View your past timesheet submissions.
				</p>
			</div>

			{timesheets.length === 0 ? (
				<div className="text-center py-12 border rounded-lg bg-muted/20">
					<Calendar className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
					<h2 className="text-lg font-semibold mb-2">No timesheets yet</h2>
					<p className="text-muted-foreground">
						You haven't submitted any timesheets. Head over to the Submit page
						to get started.
					</p>
				</div>
			) : (
				<div className="space-y-4">
					{timesheets.map((timesheet) => (
						<TimesheetCard key={timesheet.id} timesheet={timesheet} />
					))}
				</div>
			)}
		</div>
	);
}
