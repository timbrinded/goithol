import { useForm } from "@tanstack/react-form";
import { useQuery } from "@tanstack/react-query";
import { Loader2, Plus, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { EntryType, Project } from "@/schemas/timesheet";
import { hasTimesheetForWeek } from "@/server/timesheets";
import { EntryRow } from "./EntryRow";
import { MissedWeeksAlert } from "./MissedWeeksAlert";
import { QuickHolidayButtons } from "./QuickHolidayButtons";
import { TotalIndicator } from "./TotalIndicator";
import { WeekSelector } from "./WeekSelector";

export interface TimesheetEntryData {
	projectId: number | null;
	days: number;
	entryType: EntryType;
}

interface TimesheetFormValues {
	weekStart: string;
	entries: TimesheetEntryData[];
}

interface TimesheetFormProps {
	projects: Project[];
	missedWeeks: string[];
	initialWeekStart: string;
	defaultProjectId?: number | null;
	initialEntries?: TimesheetEntryData[];
	onSubmit: (data: TimesheetFormValues) => Promise<void>;
	futureWeeksAllowed?: number;
	isEditMode?: boolean;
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
	initialEntries,
	onSubmit,
	futureWeeksAllowed = 0,
	isEditMode = false,
}: TimesheetFormProps) {
	const currentMonday = getMonday(new Date());
	const maxAllowedMonday = new Date(currentMonday);
	maxAllowedMonday.setDate(maxAllowedMonday.getDate() + futureWeeksAllowed * 7);

	const form = useForm({
		defaultValues: {
			weekStart: initialWeekStart,
			entries: initialEntries ?? [
				{
					projectId: defaultProjectId ?? null,
					days: 5,
					entryType: "work" as EntryType,
				},
			],
		} satisfies TimesheetFormValues,

		onSubmit: async ({ value }) => {
			await onSubmit(value);
		},
	});

	return (
		<form.Subscribe selector={(state) => state.values}>
			{(values) => (
				<TimesheetFormContent
					form={form}
					values={values}
					projects={projects}
					missedWeeks={missedWeeks}
					defaultProjectId={defaultProjectId}
					maxAllowedMonday={maxAllowedMonday}
					futureWeeksAllowed={futureWeeksAllowed}
					isEditMode={isEditMode}
				/>
			)}
		</form.Subscribe>
	);
}

// Inner component that receives reactive values
function TimesheetFormContent({
	form,
	values,
	projects,
	missedWeeks,
	defaultProjectId,
	maxAllowedMonday,
	futureWeeksAllowed,
	isEditMode,
}: {
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	form: any;
	values: TimesheetFormValues;
	projects: Project[];
	missedWeeks: string[];
	defaultProjectId?: number | null;
	maxAllowedMonday: Date;
	futureWeeksAllowed: number;
	isEditMode: boolean;
}) {
	const selectedWeek = values.weekStart;
	const totalDays = values.entries.reduce((sum, e) => sum + e.days, 0);
	const isSubmitting = form.state.isSubmitting;

	// Reactive query: refetches when selected week changes
	const { data: hasExisting = false, isLoading: checkingExisting } = useQuery({
		queryKey: ["hasTimesheet", selectedWeek],
		queryFn: () =>
			hasTimesheetForWeek({ data: { weekStart: selectedWeek } }).then(
				(result) => result ?? false,
			),
		enabled: !isEditMode && !!selectedWeek,
		staleTime: 0, // Always check fresh
	});

	// Validation derived from form state + query result
	const selectedDate = new Date(selectedWeek);
	const isBeyondLimit = selectedDate > maxAllowedMonday;
	const totalValid = Math.abs(totalDays - 5) < 0.001;
	const canSubmit =
		totalValid &&
		!isBeyondLimit &&
		!isSubmitting &&
		!checkingExisting &&
		(isEditMode || !hasExisting);

	// Determine error message
	let errorMessage: string | null = null;
	if (!totalValid) {
		errorMessage = "Total days must equal exactly 5";
	} else if (isBeyondLimit) {
		errorMessage = `Cannot submit more than ${futureWeeksAllowed} week(s) in advance`;
	} else if (!isEditMode && hasExisting) {
		errorMessage = "Already submitted for this week";
	}

	const createDefaultEntry = (): TimesheetEntryData => ({
		projectId: defaultProjectId ?? null,
		days: Math.max(0.5, 5 - totalDays),
		entryType: "work",
	});

	return (
		<form
			onSubmit={(e) => {
				e.preventDefault();
				e.stopPropagation();
				form.handleSubmit();
			}}
			className="space-y-6"
		>
			{/* Missed weeks alert */}
			<form.Field name="weekStart">
				{(field: { handleChange: (week: string) => void }) => (
					<MissedWeeksAlert
						missedWeeks={missedWeeks}
						onSelectWeek={(week) => field.handleChange(week)}
					/>
				)}
			</form.Field>

			{/* Week selector - disabled in edit mode */}
			<div className="flex justify-center">
				<form.Field name="weekStart">
					{(field: { state: { value: string }; handleChange: (week: string) => void }) => (
						<WeekSelector
							weekStart={field.state.value}
							onChange={(week) => field.handleChange(week)}
							disabled={isSubmitting || isEditMode}
							futureWeeksAllowed={futureWeeksAllowed}
						/>
					)}
				</form.Field>
			</div>

			{/* Already submitted warning - don't show in edit mode */}
			{hasExisting && !isEditMode && (
				<div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-blue-700">
					You have already submitted a timesheet for this week.
					{checkingExisting && " (checking...)"}
				</div>
			)}

			{/* Entries - using field array */}
			<div className="space-y-4">
				<h3 className="font-semibold text-lg">Time Entries</h3>

				<form.Field name="entries" mode="array">
					{(entriesField: {
						state: { value: TimesheetEntryData[] };
						pushValue: (entry: TimesheetEntryData) => void;
						removeValue: (index: number) => void;
					}) => (
						<>
							{entriesField.state.value.map((_: TimesheetEntryData, index: number) => (
								<form.Field key={index} name={`entries[${index}]`}>
									{(entryField: {
										state: { value: TimesheetEntryData };
										handleChange: (updated: TimesheetEntryData) => void;
									}) => (
										<EntryRow
											entry={entryField.state.value}
											onChange={(updated) => entryField.handleChange(updated)}
											onRemove={() => entriesField.removeValue(index)}
											projects={projects}
											disabled={isSubmitting}
											canRemove={entriesField.state.value.length > 1}
										/>
									)}
								</form.Field>
							))}

							<div className="flex flex-wrap items-center gap-4">
								<Button
									type="button"
									variant="outline"
									onClick={() => entriesField.pushValue(createDefaultEntry())}
									disabled={isSubmitting || totalDays >= 5}
								>
									<Plus className="h-4 w-4 mr-2" />
									Add Entry
								</Button>

								<QuickHolidayButtons
									onAddEntry={(entry) => entriesField.pushValue(entry)}
									currentTotal={totalDays}
									disabled={isSubmitting}
								/>
							</div>
						</>
					)}
				</form.Field>
			</div>

			{/* Total indicator */}
			<TotalIndicator total={totalDays} />

			{/* Error message */}
			{errorMessage && (
				<div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-700">
					{errorMessage}
				</div>
			)}

			{/* Submit button */}
			<div className="flex justify-end">
				<Button
					type="submit"
					disabled={!canSubmit}
					className="min-w-[150px]"
				>
					{isSubmitting ? (
						<>
							<Loader2 className="h-4 w-4 mr-2 animate-spin" />
							{isEditMode ? "Updating..." : "Submitting..."}
						</>
					) : checkingExisting ? (
						<>
							<Loader2 className="h-4 w-4 mr-2 animate-spin" />
							Checking...
						</>
					) : (
						<>
							<Send className="h-4 w-4 mr-2" />
							{isEditMode ? "Update Timesheet" : "Submit Timesheet"}
						</>
					)}
				</Button>
			</div>
		</form>
	);
}
