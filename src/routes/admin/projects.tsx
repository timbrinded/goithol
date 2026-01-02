import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Check, Loader2, Pencil, Plus, X } from "lucide-react";
import { useId, useState } from "react";
import type { Project } from "@/schemas/timesheet";
import {
	createProject,
	deactivateProject,
	getAllProjects,
	updateProject,
} from "@/server/projects";

export const Route = createFileRoute("/admin/projects")({
	component: AdminProjectsPage,
});

interface EditingProject {
	id: number | null;
	name: string;
	code: string;
	isActive: boolean;
}

function ProjectRow({
	project,
	onEdit,
	onToggleActive,
	isUpdating,
}: {
	project: Project;
	onEdit: (project: Project) => void;
	onToggleActive: (project: Project) => void;
	isUpdating: boolean;
}) {
	return (
		<tr className={`border-b ${!project.isActive ? "bg-muted/30" : ""}`}>
			<td className="p-3">
				<span className="font-mono text-sm bg-muted px-2 py-1 rounded">
					{project.code}
				</span>
			</td>
			<td className="p-3">
				<span className={!project.isActive ? "text-muted-foreground" : ""}>
					{project.name}
				</span>
			</td>
			<td className="p-3">
				<span
					className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
						project.isActive
							? "bg-green-100 text-green-700"
							: "bg-gray-100 text-gray-600"
					}`}
				>
					{project.isActive ? "Active" : "Inactive"}
				</span>
			</td>
			<td className="p-3 text-right">
				<div className="flex items-center justify-end gap-2">
					<button
						type="button"
						onClick={() => onEdit(project)}
						className="p-2 hover:bg-muted rounded-lg"
						title="Edit project"
					>
						<Pencil className="h-4 w-4" />
					</button>
					<button
						type="button"
						onClick={() => onToggleActive(project)}
						disabled={isUpdating}
						className={`p-2 rounded-lg ${
							project.isActive
								? "hover:bg-red-100 text-red-600"
								: "hover:bg-green-100 text-green-600"
						}`}
						title={project.isActive ? "Deactivate" : "Activate"}
					>
						{project.isActive ? (
							<X className="h-4 w-4" />
						) : (
							<Check className="h-4 w-4" />
						)}
					</button>
				</div>
			</td>
		</tr>
	);
}

function ProjectForm({
	project,
	onSave,
	onCancel,
	isSaving,
}: {
	project: EditingProject;
	onSave: (project: EditingProject) => void;
	onCancel: () => void;
	isSaving: boolean;
}) {
	const formId = useId();
	const codeId = `${formId}-code`;
	const nameId = `${formId}-name`;

	const [name, setName] = useState(project.name);
	const [code, setCode] = useState(project.code);

	const handleSubmit = (e: React.FormEvent) => {
		e.preventDefault();
		onSave({ ...project, name, code });
	};

	return (
		<form onSubmit={handleSubmit} className="border rounded-lg p-4 bg-muted/20">
			<h3 className="font-semibold mb-4">
				{project.id ? "Edit Project" : "New Project"}
			</h3>
			<div className="grid grid-cols-2 gap-4 mb-4">
				<div>
					<label htmlFor={codeId} className="block text-sm font-medium mb-1">
						Code
					</label>
					<input
						id={codeId}
						type="text"
						value={code}
						onChange={(e) => setCode(e.target.value.toUpperCase())}
						placeholder="PROJ-001"
						maxLength={20}
						required
						className="w-full px-3 py-2 border rounded-lg"
					/>
				</div>
				<div>
					<label htmlFor={nameId} className="block text-sm font-medium mb-1">
						Name
					</label>
					<input
						id={nameId}
						type="text"
						value={name}
						onChange={(e) => setName(e.target.value)}
						placeholder="Project Name"
						required
						className="w-full px-3 py-2 border rounded-lg"
					/>
				</div>
			</div>
			<div className="flex justify-end gap-2">
				<button
					type="button"
					onClick={onCancel}
					className="px-4 py-2 border rounded-lg hover:bg-muted"
				>
					Cancel
				</button>
				<button
					type="submit"
					disabled={isSaving || !name || !code}
					className="px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 disabled:opacity-50"
				>
					{isSaving ? (
						<Loader2 className="h-4 w-4 animate-spin" />
					) : project.id ? (
						"Save Changes"
					) : (
						"Create Project"
					)}
				</button>
			</div>
		</form>
	);
}

function AdminProjectsPage() {
	const queryClient = useQueryClient();
	const [editingProject, setEditingProject] = useState<EditingProject | null>(
		null,
	);

	// Use select to ensure array
	const { data: projects = [], isLoading } = useQuery({
		queryKey: ["allProjects"],
		queryFn: () => getAllProjects(),
		select: (data) => (Array.isArray(data) ? data : []),
	});

	const createMutation = useMutation({
		mutationFn: (data: { name: string; code: string }) =>
			createProject({ data }),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["allProjects"] });
			setEditingProject(null);
		},
	});

	const updateMutation = useMutation({
		mutationFn: (data: {
			id: number;
			name: string;
			code: string;
			isActive: boolean;
		}) => updateProject({ data }),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["allProjects"] });
			setEditingProject(null);
		},
	});

	const deactivateMutation = useMutation({
		mutationFn: (id: number) => deactivateProject({ data: { id } }),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["allProjects"] });
		},
	});

	const handleSave = (project: EditingProject) => {
		if (project.id) {
			updateMutation.mutate({
				id: project.id,
				name: project.name,
				code: project.code,
				isActive: project.isActive,
			});
		} else {
			createMutation.mutate({ name: project.name, code: project.code });
		}
	};

	const handleToggleActive = (project: Project) => {
		if (project.isActive) {
			deactivateMutation.mutate(project.id);
		} else {
			updateMutation.mutate({ ...project, isActive: true });
		}
	};

	if (isLoading) {
		return (
			<div className="flex items-center justify-center min-h-[400px]">
				<Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
			</div>
		);
	}

	const activeProjects = projects.filter((p) => p.isActive);
	const inactiveProjects = projects.filter((p) => !p.isActive);

	return (
		<div>
			<div className="flex items-center justify-between mb-6">
				<div>
					<h1 className="text-2xl font-bold">Projects</h1>
					<p className="text-muted-foreground">
						Manage projects that staff can allocate time to.
					</p>
				</div>
				{!editingProject && (
					<button
						type="button"
						onClick={() =>
							setEditingProject({
								id: null,
								name: "",
								code: "",
								isActive: true,
							})
						}
						className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90"
					>
						<Plus className="h-4 w-4" />
						Add Project
					</button>
				)}
			</div>

			{editingProject && (
				<div className="mb-6">
					<ProjectForm
						project={editingProject}
						onSave={handleSave}
						onCancel={() => setEditingProject(null)}
						isSaving={createMutation.isPending || updateMutation.isPending}
					/>
				</div>
			)}

			{activeProjects.length > 0 && (
				<div className="mb-6">
					<h2 className="text-lg font-semibold mb-3">
						Active Projects ({activeProjects.length})
					</h2>
					<div className="border rounded-lg overflow-hidden">
						<table className="w-full">
							<thead className="bg-muted/50">
								<tr>
									<th className="p-3 text-left font-semibold w-32">Code</th>
									<th className="p-3 text-left font-semibold">Name</th>
									<th className="p-3 text-left font-semibold w-24">Status</th>
									<th className="p-3 text-right font-semibold w-24">Actions</th>
								</tr>
							</thead>
							<tbody>
								{activeProjects.map((project) => (
									<ProjectRow
										key={project.id}
										project={project}
										onEdit={(p) =>
											setEditingProject({
												id: p.id,
												name: p.name,
												code: p.code,
												isActive: p.isActive,
											})
										}
										onToggleActive={handleToggleActive}
										isUpdating={deactivateMutation.isPending}
									/>
								))}
							</tbody>
						</table>
					</div>
				</div>
			)}

			{inactiveProjects.length > 0 && (
				<div>
					<h2 className="text-lg font-semibold mb-3 text-muted-foreground">
						Inactive Projects ({inactiveProjects.length})
					</h2>
					<div className="border rounded-lg overflow-hidden">
						<table className="w-full">
							<thead className="bg-muted/50">
								<tr>
									<th className="p-3 text-left font-semibold w-32">Code</th>
									<th className="p-3 text-left font-semibold">Name</th>
									<th className="p-3 text-left font-semibold w-24">Status</th>
									<th className="p-3 text-right font-semibold w-24">Actions</th>
								</tr>
							</thead>
							<tbody>
								{inactiveProjects.map((project) => (
									<ProjectRow
										key={project.id}
										project={project}
										onEdit={(p) =>
											setEditingProject({
												id: p.id,
												name: p.name,
												code: p.code,
												isActive: p.isActive,
											})
										}
										onToggleActive={handleToggleActive}
										isUpdating={updateMutation.isPending}
									/>
								))}
							</tbody>
						</table>
					</div>
				</div>
			)}

			{projects.length === 0 && (
				<div className="text-center py-12 border rounded-lg bg-muted/20">
					<p className="text-muted-foreground mb-4">
						No projects have been created yet.
					</p>
					<button
						type="button"
						onClick={() =>
							setEditingProject({
								id: null,
								name: "",
								code: "",
								isActive: true,
							})
						}
						className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90"
					>
						<Plus className="h-4 w-4" />
						Create First Project
					</button>
				</div>
			)}
		</div>
	);
}
