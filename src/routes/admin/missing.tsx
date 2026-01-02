import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { AlertTriangle, Loader2, Mail, UserX } from "lucide-react";
import { getMissingTimesheets } from "@/server/admin";
import { getCurrentWeekStart } from "@/server/timesheets";

export const Route = createFileRoute("/admin/missing")({
	component: MissingTimesheetsPage,
});

function formatWeekRange(weekStart: string): string {
	const start = new Date(weekStart);
	const end = new Date(start);
	end.setDate(end.getDate() + 4);

	return `${start.toLocaleDateString("en-GB", { day: "numeric", month: "short" })} - ${end.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}`;
}

function MissingTimesheetsPage() {
	const { data: weekStart } = useQuery({
		queryKey: ["currentWeekStart"],
		queryFn: () => getCurrentWeekStart(),
	});

	// Use select to ensure array
	const { data: users = [], isLoading } = useQuery({
		queryKey: ["missingTimesheets", weekStart],
		queryFn: () =>
			weekStart
				? getMissingTimesheets({ data: { weekStart } })
				: Promise.resolve([]),
		select: (data) => (Array.isArray(data) ? data : []),
		enabled: !!weekStart,
	});

	if (isLoading || !weekStart) {
		return (
			<div className="flex items-center justify-center min-h-[400px]">
				<Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
			</div>
		);
	}

	return (
		<div>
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

					<div className="border rounded-lg overflow-hidden">
						<table className="w-full">
							<thead className="bg-muted/50">
								<tr>
									<th className="p-3 text-left font-semibold">User</th>
									<th className="p-3 text-left font-semibold">Email</th>
									<th className="p-3 text-right font-semibold">Actions</th>
								</tr>
							</thead>
							<tbody>
								{users.map((user) => {
									const userName =
										[user.firstName, user.lastName].filter(Boolean).join(" ") ||
										"Unknown";
									return (
										<tr key={user.id} className="border-b hover:bg-muted/50">
											<td className="p-3">
												<div className="flex items-center gap-2">
													<UserX className="h-4 w-4 text-muted-foreground" />
													<span className="font-medium">{userName}</span>
												</div>
											</td>
											<td className="p-3 text-muted-foreground">
												{user.email}
											</td>
											<td className="p-3 text-right">
												<a
													href={`mailto:${user.email}?subject=Missing Timesheet - ${formatWeekRange(weekStart)}&body=Hi ${user.firstName || "there"},%0A%0AThis is a friendly reminder that you haven't submitted your timesheet for the week of ${formatWeekRange(weekStart)}.%0A%0APlease submit it as soon as possible.%0A%0AThanks!`}
													className="inline-flex items-center gap-1 px-3 py-1.5 text-sm bg-primary text-primary-foreground rounded-lg hover:bg-primary/90"
												>
													<Mail className="h-4 w-4" />
													Send Reminder
												</a>
											</td>
										</tr>
									);
								})}
							</tbody>
						</table>
					</div>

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
