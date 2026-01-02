import * as ShadcnSelect from "@/components/ui/select";
import type { Project } from "@/schemas/timesheet";

interface ProjectSelectProps {
	value: number | null;
	onChange: (projectId: number | null) => void;
	projects: Project[];
	disabled?: boolean;
	placeholder?: string;
}

export function ProjectSelect({
	value,
	onChange,
	projects,
	disabled,
	placeholder = "Select a project",
}: ProjectSelectProps) {
	// Defensive: ensure we always have an array
	const safeProjects = Array.isArray(projects) ? projects : [];

	return (
		<ShadcnSelect.Select
			value={value?.toString() ?? ""}
			onValueChange={(val) => onChange(val ? Number.parseInt(val, 10) : null)}
			disabled={disabled}
		>
			<ShadcnSelect.SelectTrigger className="w-full">
				<ShadcnSelect.SelectValue placeholder={placeholder} />
			</ShadcnSelect.SelectTrigger>
			<ShadcnSelect.SelectContent>
				<ShadcnSelect.SelectGroup>
					<ShadcnSelect.SelectLabel>Projects</ShadcnSelect.SelectLabel>
					{safeProjects.map((project) => (
						<ShadcnSelect.SelectItem
							key={project.id}
							value={project.id.toString()}
						>
							<span className="font-mono text-xs text-muted-foreground mr-2">
								{project.code}
							</span>
							{project.name}
						</ShadcnSelect.SelectItem>
					))}
				</ShadcnSelect.SelectGroup>
			</ShadcnSelect.SelectContent>
		</ShadcnSelect.Select>
	);
}
