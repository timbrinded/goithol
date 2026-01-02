import { CalendarDays, PlusCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { EntryType } from "@/schemas/timesheet";

interface TimesheetEntryData {
	projectId: number | null;
	days: number;
	entryType: EntryType;
}

interface QuickHolidayButtonsProps {
	onAddEntry: (entry: TimesheetEntryData) => void;
	disabled?: boolean;
	currentTotal: number;
}

export function QuickHolidayButtons({
	onAddEntry,
	disabled,
	currentTotal,
}: QuickHolidayButtonsProps) {
	const remainingDays = 5 - currentTotal;

	const addHoliday = (days: number) => {
		if (days > remainingDays) return;
		onAddEntry({
			projectId: null,
			days,
			entryType: "holiday",
		});
	};

	const addSickDay = () => {
		if (remainingDays < 1) return;
		onAddEntry({
			projectId: null,
			days: Math.min(1, remainingDays),
			entryType: "sick",
		});
	};

	return (
		<div className="flex flex-wrap gap-2">
			<span className="text-sm text-muted-foreground flex items-center mr-2">
				<PlusCircle className="h-4 w-4 mr-1" />
				Quick add:
			</span>

			{[1, 2, 3, 4, 5].map((days) => (
				<Button
					key={days}
					type="button"
					variant="outline"
					size="sm"
					onClick={() => addHoliday(days)}
					disabled={disabled || days > remainingDays}
					className="gap-1"
				>
					<CalendarDays className="h-3 w-3" />
					{days} day{days > 1 ? "s" : ""} holiday
				</Button>
			))}

			<Button
				type="button"
				variant="outline"
				size="sm"
				onClick={addSickDay}
				disabled={disabled || remainingDays < 1}
				className="gap-1 border-yellow-500 text-yellow-600 hover:bg-yellow-50"
			>
				Sick day
			</Button>
		</div>
	);
}
