import { createFileRoute } from "@tanstack/react-router";
import { createColumnHelper } from "@tanstack/react-table";
import { AlertTriangle, Mail, UserX } from "lucide-react";
import { DataTable } from "@/components/ui/data-table";
import { getMissingTimesheets } from "@/server/admin";
import { getCurrentWeekStart } from "@/server/timesheets";

interface MissingUser {
	id: string;
	email: string;
	firstName: string | null;
	lastName: string | null;
}

export const Route = createFileRoute("/admin/missing")({
	loader: async () => {
		const weekStart = await getCurrentWeekStart();
		const users = weekStart
			? await getMissingTimesheets({ data: { weekStart } })
			: [];
		return {
			weekStart: weekStart ?? new Date().toISOString().split("T")[0],
			users: Array.isArray(users) ? users : [],
		};
	},
	component: MissingTimesheetsPage,
});

function formatWeekRange(weekStart: string): string {
	const start = new Date(weekStart);
	const end = new Date(start);
	end.setDate(end.getDate() + 4);

	return `${start.toLocaleDateString("en-GB", { day: "numeric", month: "short" })} - ${end.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}`;
}

const columnHelper = createColumnHelper<MissingUser>();

function createMissingColumns(weekStart: string) {
	return [
		columnHelper.accessor(
			(row) =>
				[row.firstName, row.lastName].filter(Boolean).join(" ") || "Unknown",
			{
				id: "name",
				header: "User",
				cell: ({ getValue }) => (
					<div className="flex items-center gap-2">
						<UserX className="h-4 w-4 text-muted-foreground" />
						<span className="font-medium">{getValue()}</span>
					</div>
				),
			},
		),
		columnHelper.accessor("email", {
			header: "Email",
			meta: { cellClassName: "text-muted-foreground" },
		}),
		columnHelper.display({
			id: "actions",
			header: "Actions",
			meta: { headerClassName: "text-right", cellClassName: "text-right" },
			enableSorting: false,
			cell: ({ row }) => {
				const weekRange = formatWeekRange(weekStart);
				const firstName = row.original.firstName || "there";
				return (
					<a
						href={`mailto:${row.original.email}?subject=Missing Timesheet - ${weekRange}&body=Hi ${firstName},%0A%0AThis is a friendly reminder that you haven't submitted your timesheet for the week of ${weekRange}.%0A%0APlease submit it as soon as possible.%0A%0AThanks!`}
						className="inline-flex items-center gap-1 px-3 py-1.5 text-sm bg-primary text-primary-foreground rounded-lg hover:bg-primary/90"
					>
						<Mail className="h-4 w-4" />
						Send Reminder
					</a>
				);
			},
		}),
	];
}

function MissingTimesheetsPage() {
	const { weekStart, users } = Route.useLoaderData();
	const columns = createMissingColumns(weekStart);

	return (
		<div className="max-w-6xl mx-auto p-6">
			<div className="mb-6">
				<h1 className="text-2xl font-bold">Missing Timesheets</h1>
				<p className="text-muted-foreground">
					Users who haven't submitted for the week of{" "}
					<strong>{formatWeekRange(weekStart)}</strong>
				</p>
			</div>

			{users.length === 0 ? (
				<div className="text-center py-12 border rounded-lg bg-green-50">
					<div className="text-green-600 mb-2">
						<Mail className="h-12 w-12 mx-auto" />
					</div>
					<h2 className="text-lg font-semibold text-green-700 mb-2">
						All caught up!
					</h2>
					<p className="text-green-600">
						Everyone has submitted their timesheets for this week.
					</p>
				</div>
			) : (
				<>
					<div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6 flex items-start gap-3">
						<AlertTriangle className="h-5 w-5 text-yellow-600 mt-0.5" />
						<div>
							<p className="font-medium text-yellow-800">
								{users.length} user{users.length === 1 ? "" : "s"} missing
								timesheets
							</p>
							<p className="text-sm text-yellow-700">
								These users have not submitted their timesheet for the current
								week.
							</p>
						</div>
					</div>

					<DataTable
						columns={columns}
						data={users}
						emptyMessage="No missing timesheets."
					/>

					<div className="mt-4 text-sm text-muted-foreground">
						<p>
							Note: Slack integration for bulk reminders is planned for Phase 2.
						</p>
					</div>
				</>
			)}
		</div>
	);
}
