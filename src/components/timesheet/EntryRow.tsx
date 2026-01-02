import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import * as ShadcnSelect from "@/components/ui/select";
import type { EntryType, Project } from "@/schemas/timesheet";
import { DayInput } from "./DayInput";
import { ProjectSelect } from "./ProjectSelect";

interface TimesheetEntryData {
	projectId: number | null;
	days: number;
	entryType: EntryType;
}

interface EntryRowProps {
	entry: TimesheetEntryData;
	onChange: (entry: TimesheetEntryData) => void;
	onRemove: () => void;
	projects: Project[];
	disabled?: boolean;
	canRemove?: boolean;
}

const ENTRY_TYPES: Array<{ value: EntryType; label: string }> = [
	{ value: "work", label: "Work" },
	{ value: "holiday", label: "Holiday" },
	{ value: "sick", label: "Sick Leave" },
];

export function EntryRow({
	entry,
	onChange,
	onRemove,
	projects,
	disabled,
	canRemove = true,
}: EntryRowProps) {
	const updateField = <K extends keyof TimesheetEntryData>(
		field: K,
		value: TimesheetEntryData[K],
	) => {
		onChange({ ...entry, [field]: value });
	};

	const isNonWorkEntry = entry.entryType !== "work";

	return (
		<div className="flex items-start gap-4 p-4 border rounded-lg bg-card">
			<div className="flex-1 space-y-3">
				<div className="grid grid-cols-1 md:grid-cols-3 gap-4">
					{/* Entry Type */}
					<div>
						<label className="text-sm font-medium mb-1 block">Type</label>
						<ShadcnSelect.Select
							value={entry.entryType}
							onValueChange={(val) =>
								updateField("entryType", val as EntryType)
							}
							disabled={disabled}
						>
							<ShadcnSelect.SelectTrigger>
								<ShadcnSelect.SelectValue />
							</ShadcnSelect.SelectTrigger>
							<ShadcnSelect.SelectContent>
								{ENTRY_TYPES.map((type) => (
									<ShadcnSelect.SelectItem key={type.value} value={type.value}>
										{type.label}
									</ShadcnSelect.SelectItem>
								))}
							</ShadcnSelect.SelectContent>
						</ShadcnSelect.Select>
					</div>

					{/* Project (only for work entries) */}
					<div>
						<label className="text-sm font-medium mb-1 block">Project</label>
						{isNonWorkEntry ? (
							<div className="h-10 flex items-center text-muted-foreground text-sm">
								N/A for {entry.entryType}
							</div>
						) : (
							<ProjectSelect
								value={entry.projectId}
								onChange={(id) => updateField("projectId", id)}
								projects={projects}
								disabled={disabled}
							/>
						)}
					</div>

					{/* Days */}
					<div>
						<label className="text-sm font-medium mb-1 block">Days</label>
						<DayInput
							value={entry.days}
							onChange={(days) => updateField("days", days)}
							disabled={disabled}
						/>
					</div>
				</div>
			</div>

			{canRemove && (
				<Button
					type="button"
					variant="ghost"
					size="icon"
					onClick={onRemove}
					disabled={disabled}
					className="text-destructive hover:text-destructive mt-6"
				>
					<Trash2 className="h-4 w-4" />
				</Button>
			)}
		</div>
	);
}
