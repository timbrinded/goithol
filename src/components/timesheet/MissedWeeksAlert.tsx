import { AlertTriangle } from "lucide-react";

interface MissedWeeksAlertProps {
	missedWeeks: string[]; // Array of ISO date strings
	onSelectWeek: (weekStart: string) => void;
}

function formatWeekDate(isoDate: string): string {
	const date = new Date(isoDate);
	return date.toLocaleDateString("en-GB", {
		day: "numeric",
		month: "short",
		year: "numeric",
	});
}

export function MissedWeeksAlert({
	missedWeeks,
	onSelectWeek,
}: MissedWeeksAlertProps) {
	// Defensive check: ensure missedWeeks is actually an array
	if (!Array.isArray(missedWeeks) || missedWeeks.length === 0) return null;

	// Show only the most recent 5 missed weeks
	const recentMissed = missedWeeks.slice(-5);
	const hasMore = missedWeeks.length > 5;

	return (
		<div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
			<div className="flex items-start gap-3">
				<AlertTriangle className="h-5 w-5 text-yellow-600 mt-0.5" />
				<div className="flex-1">
					<h3 className="font-semibold text-yellow-800">
						You have {missedWeeks.length} missed timesheet
						{missedWeeks.length > 1 ? "s" : ""}
					</h3>
					<p className="text-sm text-yellow-700 mt-1">
						Please submit timesheets for the following weeks:
					</p>
					<div className="flex flex-wrap gap-2 mt-2">
						{recentMissed.map((weekStart) => (
							<button
								key={weekStart}
								type="button"
								onClick={() => onSelectWeek(weekStart)}
								className="text-sm bg-yellow-100 hover:bg-yellow-200 text-yellow-800 px-2 py-1 rounded transition-colors"
							>
								Week of {formatWeekDate(weekStart)}
							</button>
						))}
						{hasMore && (
							<span className="text-sm text-yellow-600 py-1">
								+{missedWeeks.length - 5} more
							</span>
						)}
					</div>
				</div>
			</div>
		</div>
	);
}
