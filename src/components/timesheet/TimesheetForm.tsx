import { useForm } from "@tanstack/react-form";
import { Loader2, Plus, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { EntryType, Project } from "@/schemas/timesheet";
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
	existingSubmission?: boolean;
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
	existingSubmission,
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

		// Form-level validation
		validators: {
			onChange: ({ value }) => {
				const totalDays = value.entries.reduce((sum, e) => sum + e.days, 0);
				const selectedDate = new Date(value.weekStart);
				const isBeyondLimit = selectedDate > maxAllowedMonday;

				if (Math.abs(totalDays - 5) >= 0.001) {
					return "Total days must equal exactly 5";
				}
				if (isBeyondLimit) {
					return `Cannot submit more than ${futureWeeksAllowed} week(s) in advance`;
				}
				if (!isEditMode && existingSubmission) {
					return "Already submitted for this week";
				}
				return undefined;
			},
		},

		onSubmit: async ({ value }) => {
			await onSubmit(value);
		},
	});

	// Computed values from form state
	const totalDays = form.state.values.entries.reduce((sum, e) => sum + e.days, 0);
	const isSubmitting = form.state.isSubmitting;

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
				{(field) => (
					<MissedWeeksAlert
						missedWeeks={missedWeeks}
						onSelectWeek={(week) => field.handleChange(week)}
					/>
				)}
			</form.Field>

			{/* Week selector - disabled in edit mode */}
			<div className="flex justify-center">
				<form.Field name="weekStart">
					{(field) => (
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
			{existingSubmission && !isEditMode && (
				<div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-blue-700">
					You have already submitted a timesheet for this week.
				</div>
			)}

			{/* Entries - using field array */}
			<div className="space-y-4">
				<h3 className="font-semibold text-lg">Time Entries</h3>

				<form.Field name="entries" mode="array">
					{(entriesField) => (
						<>
							{entriesField.state.value.map((_, index) => (
								<form.Field key={index} name={`entries[${index}]`}>
									{(entryField) => (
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

			{/* Error message - from form-level validation or submission errors */}
			<form.Subscribe selector={(state) => state.errors}>
				{(errors) =>
					errors.length > 0 && (
						<div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-700">
							{errors.join(", ")}
						</div>
					)
				}
			</form.Subscribe>

			{/* Submit button */}
			<div className="flex justify-end">
				<form.Subscribe
					selector={(state) => ({
						canSubmit: state.canSubmit,
						isSubmitting: state.isSubmitting,
					})}
				>
					{({ canSubmit, isSubmitting }) => (
						<Button
							type="submit"
							disabled={!canSubmit || isSubmitting}
							className="min-w-[150px]"
						>
							{isSubmitting ? (
								<>
									<Loader2 className="h-4 w-4 mr-2 animate-spin" />
									{isEditMode ? "Updating..." : "Submitting..."}
								</>
							) : (
								<>
									<Send className="h-4 w-4 mr-2" />
									{isEditMode ? "Update Timesheet" : "Submit Timesheet"}
								</>
							)}
						</Button>
					)}
				</form.Subscribe>
			</div>
		</form>
	);
}
