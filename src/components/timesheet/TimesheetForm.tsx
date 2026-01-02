import { Loader2, Plus, Send } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { EntryType, Project } from "@/schemas/timesheet";
import { EntryRow } from "./EntryRow";
import { MissedWeeksAlert } from "./MissedWeeksAlert";
import { QuickHolidayButtons } from "./QuickHolidayButtons";
import { TotalIndicator } from "./TotalIndicator";
import { WeekSelector } from "./WeekSelector";

interface TimesheetEntryData {
	projectId: number | null;
	days: number;
	entryType: EntryType;
}

interface TimesheetFormProps {
	projects: Project[];
	missedWeeks: string[];
	initialWeekStart: string;
	defaultProjectId?: number | null;
	onSubmit: (data: {
		weekStart: string;
		entries: TimesheetEntryData[];
	}) => Promise<void>;
	existingSubmission?: boolean;
	futureWeeksAllowed?: number;
}

function getMonday(date: Date): Date {
	const d = new Date(date);
	const day = d.getDay();
	const diff = d.getDate() - day + (day === 0 ? -6 : 1);
	d.setDate(diff);
	d.setHours(0, 0, 0, 0);
	return d;
}

export function TimesheetForm({
	projects,
	missedWeeks,
	initialWeekStart,
	defaultProjectId,
	onSubmit,
	existingSubmission,
	futureWeeksAllowed = 0,
}: TimesheetFormProps) {
	const [weekStart, setWeekStart] = useState(initialWeekStart);
	const [entries, setEntries] = useState<TimesheetEntryData[]>([
		{
			projectId: defaultProjectId ?? null,
			days: 5,
			entryType: "work",
		},
	]);
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [error, setError] = useState<string | null>(null);

	const currentMonday = getMonday(new Date());
	const selectedDate = new Date(weekStart);

	// Calculate max allowed week based on setting
	const maxAllowedMonday = new Date(currentMonday);
	maxAllowedMonday.setDate(maxAllowedMonday.getDate() + futureWeeksAllowed * 7);
	const isBeyondLimit = selectedDate > maxAllowedMonday;

	const totalDays = entries.reduce((sum, entry) => sum + entry.days, 0);
	const isValid =
		Math.abs(totalDays - 5) < 0.001 && !isBeyondLimit && !existingSubmission;

	const updateEntry = (index: number, entry: TimesheetEntryData) => {
		const newEntries = [...entries];
		newEntries[index] = entry;
		setEntries(newEntries);
	};

	const removeEntry = (index: number) => {
		if (entries.length > 1) {
			setEntries(entries.filter((_, i) => i !== index));
		}
	};

	const addEntry = (entry?: TimesheetEntryData) => {
		const newEntry = entry ?? {
			projectId: defaultProjectId ?? null,
			days: Math.max(0.5, 5 - totalDays),
			entryType: "work" as EntryType,
		};
		setEntries([...entries, newEntry]);
	};

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		if (!isValid) return;

		setIsSubmitting(true);
		setError(null);

		try {
			await onSubmit({ weekStart, entries });
		} catch (err) {
			setError(
				err instanceof Error ? err.message : "Failed to submit timesheet",
			);
		} finally {
			setIsSubmitting(false);
		}
	};

	return (
		<form onSubmit={handleSubmit} className="space-y-6">
			{/* Missed weeks alert */}
			<MissedWeeksAlert missedWeeks={missedWeeks} onSelectWeek={setWeekStart} />

			{/* Week selector */}
			<div className="flex justify-center">
				<WeekSelector
					weekStart={weekStart}
					onChange={setWeekStart}
					disabled={isSubmitting}
					futureWeeksAllowed={futureWeeksAllowed}
				/>
			</div>

			{/* Already submitted warning */}
			{existingSubmission && (
				<div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-blue-700">
					You have already submitted a timesheet for this week.
				</div>
			)}

			{/* Entries */}
			<div className="space-y-4">
				<h3 className="font-semibold text-lg">Time Entries</h3>

				{entries.map((entry, index) => (
					<EntryRow
						key={index}
						entry={entry}
						onChange={(updated) => updateEntry(index, updated)}
						onRemove={() => removeEntry(index)}
						projects={projects}
						disabled={isSubmitting}
						canRemove={entries.length > 1}
					/>
				))}

				<div className="flex flex-wrap items-center gap-4">
					<Button
						type="button"
						variant="outline"
						onClick={() => addEntry()}
						disabled={isSubmitting || totalDays >= 5}
					>
						<Plus className="h-4 w-4 mr-2" />
						Add Entry
					</Button>

					<QuickHolidayButtons
						onAddEntry={addEntry}
						currentTotal={totalDays}
						disabled={isSubmitting}
					/>
				</div>
			</div>

			{/* Total indicator */}
			<TotalIndicator total={totalDays} />

			{/* Error message */}
			{error && (
				<div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-700">
					{error}
				</div>
			)}

			{/* Submit button */}
			<div className="flex justify-end">
				<Button
					type="submit"
					disabled={!isValid || isSubmitting}
					className="min-w-[150px]"
				>
					{isSubmitting ? (
						<>
							<Loader2 className="h-4 w-4 mr-2 animate-spin" />
							Submitting...
						</>
					) : (
						<>
							<Send className="h-4 w-4 mr-2" />
							Submit Timesheet
						</>
					)}
				</Button>
			</div>
		</form>
	);
}
