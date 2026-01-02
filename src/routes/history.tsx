import { useMutation } from "@tanstack/react-query";
import { createFileRoute, useRouter } from "@tanstack/react-router";
import {
	Briefcase,
	Calendar,
	CalendarDays,
	Loader2,
	Pencil,
	ThermometerSun,
	Trash2,
} from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { EntryType, TimesheetWithEntries } from "@/schemas/timesheet";
import { getCurrentUser } from "@/server/auth";
import { deleteTimesheet, getUserTimesheets } from "@/server/timesheets";
import { syncCurrentUser } from "@/server/users";

export const Route = createFileRoute("/history")({
	// Auth check - runs first, redirects if not authenticated
	beforeLoad: async () => {
		const user = await getCurrentUser();
		return { user };
	},

	// Data fetching
	loader: async () => {
		const timesheets = await getUserTimesheets();

		// Sync user to DB in background (fire-and-forget)
		syncCurrentUser();

		return {
			timesheets: Array.isArray(timesheets) ? timesheets : [],
		};
	},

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

function TimesheetCard({
	timesheet,
	onDeleted,
}: {
	timesheet: TimesheetWithEntries;
	onDeleted: () => void;
}) {
	const router = useRouter();
	const entries = Array.isArray(timesheet.entries) ? timesheet.entries : [];
	const [showConfirm, setShowConfirm] = useState(false);

	const deleteMutation = useMutation({
		mutationFn: async () => {
			await deleteTimesheet({ data: { timesheetId: timesheet.id } });
		},
		onSuccess: () => {
			onDeleted();
		},
	});

	const handleEdit = () => {
		// Navigate to timesheet page with this week pre-selected
		// The form will detect existing submission and allow re-submission after delete
		router.navigate({
			to: "/timesheet",
			search: { week: timesheet.weekStart, edit: timesheet.id },
		});
	};

	const handleDelete = () => {
		if (showConfirm) {
			deleteMutation.mutate();
		} else {
			setShowConfirm(true);
		}
	};

	return (
		<div className="border rounded-lg p-4 bg-card">
			<div className="flex items-center justify-between mb-3">
				<div className="flex items-center gap-2">
					<Calendar className="h-5 w-5 text-muted-foreground" />
					<span className="font-semibold">
						{formatWeekRange(timesheet.weekStart)}
					</span>
				</div>
				<div className="flex items-center gap-2">
					<span className="text-sm text-muted-foreground">
						Submitted{" "}
						{new Date(timesheet.submittedAt).toLocaleDateString("en-GB")}
					</span>
					<Button
						variant="ghost"
						size="icon"
						onClick={handleEdit}
						title="Edit timesheet"
						className="h-8 w-8"
					>
						<Pencil className="h-4 w-4" />
					</Button>
					<Button
						variant={showConfirm ? "destructive" : "ghost"}
						size={showConfirm ? "sm" : "icon"}
						onClick={handleDelete}
						disabled={deleteMutation.isPending}
						title={showConfirm ? "Click to confirm" : "Delete timesheet"}
						className={showConfirm ? "" : "h-8 w-8"}
					>
						{deleteMutation.isPending ? (
							<Loader2 className="h-4 w-4 animate-spin" />
						) : showConfirm ? (
							"Confirm Delete"
						) : (
							<Trash2 className="h-4 w-4" />
						)}
					</Button>
					{showConfirm && (
						<Button
							variant="outline"
							size="sm"
							onClick={() => setShowConfirm(false)}
						>
							Cancel
						</Button>
					)}
				</div>
			</div>

			{deleteMutation.isError && (
				<div className="mb-3 p-2 bg-red-50 border border-red-200 rounded text-red-700 text-sm">
					Failed to delete timesheet. Please try again.
				</div>
			)}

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
	const router = useRouter();
	// Data from loader - invalidate() triggers re-fetch
	const { timesheets } = Route.useLoaderData();

	const handleDeleted = () => {
		// Invalidate router cache to re-fetch fresh data
		router.invalidate();
	};

	return (
		<div className="max-w-4xl mx-auto p-6">
			<div className="mb-8">
				<h1 className="text-3xl font-bold">My Timesheet History</h1>
				<p className="text-muted-foreground mt-1">
					View and manage your past timesheet submissions.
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
						<TimesheetCard
							key={timesheet.id}
							timesheet={timesheet}
							onDeleted={handleDeleted}
						/>
					))}
				</div>
			)}
		</div>
	);
}
