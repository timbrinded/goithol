import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";

interface WeekSelectorProps {
	weekStart: string; // ISO date string (YYYY-MM-DD)
	onChange: (weekStart: string) => void;
	disabled?: boolean;
	futureWeeksAllowed?: number; // How many weeks ahead are allowed (default 0)
}

/**
 * Get the Monday of a given date's week.
 */
function getMonday(date: Date): Date {
	const d = new Date(date);
	const day = d.getDay();
	const diff = d.getDate() - day + (day === 0 ? -6 : 1);
	d.setDate(diff);
	d.setHours(0, 0, 0, 0);
	return d;
}

/**
 * Format date as ISO string (YYYY-MM-DD).
 */
function toISODateString(date: Date): string {
	return date.toISOString().split("T")[0];
}

/**
 * Format date for display (e.g., "Mon 6 Jan - Fri 10 Jan 2025").
 */
function formatWeekRange(weekStart: string): string {
	const start = new Date(weekStart);
	const end = new Date(start);
	end.setDate(end.getDate() + 4); // Friday

	const startDay = start.toLocaleDateString("en-GB", {
		weekday: "short",
		day: "numeric",
		month: "short",
	});
	const endDay = end.toLocaleDateString("en-GB", {
		weekday: "short",
		day: "numeric",
		month: "short",
		year: "numeric",
	});

	return `${startDay} - ${endDay}`;
}

export function WeekSelector({
	weekStart,
	onChange,
	disabled,
	futureWeeksAllowed = 0,
}: WeekSelectorProps) {
	const currentMonday = getMonday(new Date());
	const selectedDate = new Date(weekStart);
	const isCurrentWeek = toISODateString(currentMonday) === weekStart;

	// Calculate max allowed week
	const maxAllowedMonday = new Date(currentMonday);
	maxAllowedMonday.setDate(maxAllowedMonday.getDate() + futureWeeksAllowed * 7);

	const isFutureWeek = selectedDate > currentMonday;
	const isBeyondLimit = selectedDate > maxAllowedMonday;
	const canGoForward = selectedDate < maxAllowedMonday;

	const goToPreviousWeek = () => {
		const prev = new Date(weekStart);
		prev.setDate(prev.getDate() - 7);
		onChange(toISODateString(prev));
	};

	const goToNextWeek = () => {
		const next = new Date(weekStart);
		next.setDate(next.getDate() + 7);
		onChange(toISODateString(next));
	};

	const goToCurrentWeek = () => {
		onChange(toISODateString(currentMonday));
	};

	return (
		<div className="flex items-center gap-4">
			<Button
				type="button"
				variant="outline"
				size="icon"
				onClick={goToPreviousWeek}
				disabled={disabled}
				aria-label="Previous week"
			>
				<ChevronLeft className="h-4 w-4" />
			</Button>

			<div className="flex flex-col items-center min-w-[240px]">
				<span className="text-lg font-semibold">
					{formatWeekRange(weekStart)}
				</span>
				{isCurrentWeek && (
					<span className="text-sm text-muted-foreground">Current week</span>
				)}
				{isFutureWeek && !isBeyondLimit && (
					<span className="text-sm text-blue-600">Future week</span>
				)}
				{isBeyondLimit && (
					<span className="text-sm text-yellow-600">Beyond allowed range</span>
				)}
			</div>

			<Button
				type="button"
				variant="outline"
				size="icon"
				onClick={goToNextWeek}
				disabled={disabled || !canGoForward}
				aria-label="Next week"
			>
				<ChevronRight className="h-4 w-4" />
			</Button>

			{!isCurrentWeek && (
				<Button
					type="button"
					variant="ghost"
					size="sm"
					onClick={goToCurrentWeek}
					disabled={disabled}
				>
					Today
				</Button>
			)}
		</div>
	);
}
