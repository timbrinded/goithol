import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import {
	Briefcase,
	CalendarDays,
	ChevronLeft,
	ChevronRight,
	ThermometerSun,
} from "lucide-react";
import { useState } from "react";
import type { AdminTimesheet, EntryType } from "@/schemas/timesheet";
import { getAllTimesheets } from "@/server/admin";

export const Route = createFileRoute("/admin/timesheets")({
	loader: async () => {
		// Initial load with first page
		const timesheets = await getAllTimesheets({
			data: { limit: 20, offset: 0 },
		});
		return { initialTimesheets: Array.isArray(timesheets) ? timesheets : [] };
	},
	component: AdminTimesheetsPage,
});

function getEntryTypeIcon(type: EntryType) {
	switch (type) {
		case "work":
			return <Briefcase className="h-3 w-3" />;
		case "holiday":
			return <CalendarDays className="h-3 w-3" />;
		case "sick":
			return <ThermometerSun className="h-3 w-3" />;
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

function formatWeekRange(weekStart: string): string {
	const start = new Date(weekStart);
	const end = new Date(start);
	end.setDate(end.getDate() + 4);

	return `${start.toLocaleDateString("en-GB", { day: "numeric", month: "short" })} - ${end.toLocaleDateString("en-GB", { day: "numeric", month: "short" })}`;
}

function TimesheetRow({ timesheet }: { timesheet: AdminTimesheet }) {
	const userName =
		[timesheet.userFirstName, timesheet.userLastName]
			.filter(Boolean)
			.join(" ") || timesheet.userEmail;
	const entries = Array.isArray(timesheet.entries) ? timesheet.entries : [];

	return (
		<tr className="border-b hover:bg-muted/50">
			<td className="p-3">
				<div className="font-medium">{userName}</div>
				<div className="text-xs text-muted-foreground">
					{timesheet.userEmail}
				</div>
			</td>
			<td className="p-3">{formatWeekRange(timesheet.weekStart)}</td>
			<td className="p-3">
				<div className="flex flex-wrap gap-1">
					{entries.map((entry) => (
						<span
							key={entry.id}
							className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium ${getEntryTypeColor(entry.entryType)}`}
							title={
								entry.entryType === "work"
									? (entry.projectName ?? "Unknown")
									: entry.entryType
							}
						>
							{getEntryTypeIcon(entry.entryType)}
							{entry.days}d
						</span>
					))}
				</div>
			</td>
			<td className="p-3 text-center font-semibold">{timesheet.totalDays}</td>
			<td className="p-3 text-sm text-muted-foreground">
				{new Date(timesheet.submittedAt).toLocaleDateString("en-GB")}
			</td>
		</tr>
	);
}

const PAGE_SIZE = 20;

function AdminTimesheetsPage() {
	const { initialTimesheets } = Route.useLoaderData();
	const [page, setPage] = useState(0);

	const { data: timesheets = [], isFetching } = useQuery({
		queryKey: ["admin-timesheets", page],
		queryFn: () =>
			getAllTimesheets({
				data: { limit: PAGE_SIZE, offset: page * PAGE_SIZE },
			}).then((data) => (Array.isArray(data) ? data : [])),
		initialData: page === 0 ? initialTimesheets : undefined,
		placeholderData: keepPreviousData,
	});

	return (
		<div className="max-w-6xl mx-auto p-6">
			<div className="mb-6">
				<h1 className="text-2xl font-bold">All Timesheets</h1>
				<p className="text-muted-foreground">
					Browse all submitted timesheets across the organization.
				</p>
			</div>

			{timesheets.length === 0 ? (
				<div className="text-center py-12 border rounded-lg bg-muted/20">
					<p className="text-muted-foreground">No timesheets found.</p>
				</div>
			) : (
				<>
					<div className="border rounded-lg overflow-hidden">
						<table className="w-full">
							<thead className="bg-muted/50">
								<tr>
									<th className="p-3 text-left font-semibold">User</th>
									<th className="p-3 text-left font-semibold">Week</th>
									<th className="p-3 text-left font-semibold">Entries</th>
									<th className="p-3 text-center font-semibold">Total</th>
									<th className="p-3 text-left font-semibold">Submitted</th>
								</tr>
							</thead>
							<tbody>
								{timesheets.map((ts) => (
									<TimesheetRow key={ts.id} timesheet={ts} />
								))}
							</tbody>
						</table>
					</div>

					<div className="flex items-center justify-between mt-4">
						<button
							type="button"
							onClick={() => setPage((p) => Math.max(0, p - 1))}
							disabled={page === 0 || isFetching}
							className="flex items-center gap-1 px-3 py-2 border rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-muted/50"
						>
							<ChevronLeft className="h-4 w-4" />
							Previous
						</button>
						<span className="text-sm text-muted-foreground">
							Page {page + 1} {isFetching && "(loading...)"}
						</span>
						<button
							type="button"
							onClick={() => setPage((p) => p + 1)}
							disabled={timesheets.length < PAGE_SIZE || isFetching}
							className="flex items-center gap-1 px-3 py-2 border rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-muted/50"
						>
							Next
							<ChevronRight className="h-4 w-4" />
						</button>
					</div>
				</>
			)}
		</div>
	);
}
