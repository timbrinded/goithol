import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { createColumnHelper } from "@tanstack/react-table";
import {
	Briefcase,
	CalendarDays,
	ChevronLeft,
	ChevronRight,
	ThermometerSun,
} from "lucide-react";
import { useState } from "react";
import { DataTable } from "@/components/ui/data-table";
import type { AdminTimesheet, EntryType } from "@/schemas/timesheet";
import { getAllTimesheets } from "@/server/admin";

export const Route = createFileRoute("/admin/timesheets")({
	loader: async () => {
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

const columnHelper = createColumnHelper<AdminTimesheet>();

const columns = [
	columnHelper.accessor(
		(row) =>
			[row.userFirstName, row.userLastName].filter(Boolean).join(" ") ||
			row.userEmail,
		{
			id: "user",
			header: "User",
			cell: ({ row }) => {
				const userName =
					[row.original.userFirstName, row.original.userLastName]
						.filter(Boolean)
						.join(" ") || row.original.userEmail;
				return (
					<div>
						<div className="font-medium">{userName}</div>
						<div className="text-xs text-muted-foreground">
							{row.original.userEmail}
						</div>
					</div>
				);
			},
		},
	),
	columnHelper.accessor("weekStart", {
		header: "Week",
		cell: ({ getValue }) => formatWeekRange(getValue()),
	}),
	columnHelper.display({
		id: "entries",
		header: "Entries",
		enableSorting: false,
		cell: ({ row }) => {
			const entries = Array.isArray(row.original.entries)
				? row.original.entries
				: [];
			return (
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
			);
		},
	}),
	columnHelper.accessor("totalDays", {
		header: "Total",
		meta: { headerClassName: "text-center", cellClassName: "text-center font-semibold" },
	}),
	columnHelper.accessor("submittedAt", {
		header: "Submitted",
		cell: ({ getValue }) =>
			new Date(getValue()).toLocaleDateString("en-GB"),
	}),
];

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

			<DataTable
				columns={columns}
				data={timesheets}
				emptyMessage="No timesheets found."
			/>

			{timesheets.length > 0 && (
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
			)}
		</div>
	);
}
