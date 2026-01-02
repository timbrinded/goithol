import { useQueries } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { BarChart3, Filter, Grid3X3, User } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
	getProjectStats,
	getTimesheetMatrix,
	getUserTotals,
} from "@/server/admin";

type ViewTab = "users" | "projects" | "matrix";

interface DateRange {
	startDate: string;
	endDate: string;
}

export const Route = createFileRoute("/admin/reports")({
	loader: async () => {
		// Default to current month
		const now = new Date();
		const startDate = new Date(now.getFullYear(), now.getMonth(), 1)
			.toISOString()
			.split("T")[0];
		const endDate = now.toISOString().split("T")[0];

		const [userTotals, projectStats, matrixData] = await Promise.all([
			getUserTotals({ data: { startDate, endDate } }),
			getProjectStats({ data: { startDate, endDate } }),
			getTimesheetMatrix({ data: { startDate, endDate } }),
		]);

		return {
			initialUserTotals: userTotals ?? [],
			initialProjectStats: projectStats ?? [],
			initialMatrixData: matrixData ?? {
				users: [],
				projects: [],
				matrix: {},
				userTotals: {},
				projectTotals: {},
			},
			defaultDateRange: { startDate, endDate },
		};
	},
	component: ReportsPage,
});

function TabButton({
	active,
	onClick,
	icon: Icon,
	label,
}: {
	active: boolean;
	onClick: () => void;
	icon: React.ComponentType<{ className?: string }>;
	label: string;
}) {
	return (
		<button
			type="button"
			onClick={onClick}
			className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${
				active
					? "bg-primary text-primary-foreground"
					: "hover:bg-muted text-muted-foreground"
			}`}
		>
			<Icon className="h-4 w-4" />
			{label}
		</button>
	);
}

function UserTotalsTable({
	data,
}: {
	data: Array<{
		userId: string;
		email: string;
		firstName: string | null;
		lastName: string | null;
		totalDays: number;
		timesheetCount: number;
	}>;
}) {
	const grandTotal = data.reduce((sum, user) => sum + user.totalDays, 0);

	return (
		<div className="border rounded-lg overflow-hidden">
			<table className="w-full">
				<thead className="bg-muted/50">
					<tr>
						<th className="p-3 text-left font-semibold">User</th>
						<th className="p-3 text-center font-semibold">Weeks Submitted</th>
						<th className="p-3 text-right font-semibold">Total Days</th>
					</tr>
				</thead>
				<tbody>
					{data.map((user) => {
						const name =
							[user.firstName, user.lastName].filter(Boolean).join(" ") ||
							user.email;
						return (
							<tr key={user.userId} className="border-b hover:bg-muted/50">
								<td className="p-3">
									<div className="font-medium">{name}</div>
									<div className="text-xs text-muted-foreground">
										{user.email}
									</div>
								</td>
								<td className="p-3 text-center">{user.timesheetCount}</td>
								<td className="p-3 text-right font-semibold">
									{user.totalDays}
								</td>
							</tr>
						);
					})}
				</tbody>
				<tfoot className="bg-muted/30 font-semibold">
					<tr>
						<td className="p-3">Total</td>
						<td className="p-3 text-center">
							{data.reduce((sum, u) => sum + u.timesheetCount, 0)}
						</td>
						<td className="p-3 text-right">{grandTotal}</td>
					</tr>
				</tfoot>
			</table>
		</div>
	);
}

function ProjectTotalsTable({
	data,
}: {
	data: Array<{
		projectId: number;
		projectName: string;
		projectCode: string;
		totalDays: number;
		uniqueUsers: number;
	}>;
}) {
	const grandTotal = data.reduce((sum, p) => sum + p.totalDays, 0);

	return (
		<div className="border rounded-lg overflow-hidden">
			<table className="w-full">
				<thead className="bg-muted/50">
					<tr>
						<th className="p-3 text-left font-semibold">Project</th>
						<th className="p-3 text-center font-semibold">Unique Users</th>
						<th className="p-3 text-right font-semibold">Total Days</th>
					</tr>
				</thead>
				<tbody>
					{data.map((project) => (
						<tr key={project.projectId} className="border-b hover:bg-muted/50">
							<td className="p-3">
								<div className="font-medium">{project.projectName}</div>
								<div className="text-xs text-muted-foreground">
									{project.projectCode}
								</div>
							</td>
							<td className="p-3 text-center">{project.uniqueUsers}</td>
							<td className="p-3 text-right font-semibold">
								{project.totalDays}
							</td>
						</tr>
					))}
				</tbody>
				<tfoot className="bg-muted/30 font-semibold">
					<tr>
						<td className="p-3">Total</td>
						<td className="p-3 text-center">-</td>
						<td className="p-3 text-right">{grandTotal}</td>
					</tr>
				</tfoot>
			</table>
		</div>
	);
}

function MatrixTable({
	data,
}: {
	data: {
		users: Array<{
			id: string;
			email: string;
			firstName: string | null;
			lastName: string | null;
		}>;
		projects: Array<{
			id: number;
			name: string;
			code: string;
		}>;
		matrix: Record<string, Record<number, number>>;
		userTotals: Record<string, number>;
		projectTotals: Record<number, number>;
	};
}) {
	const { users, projects, matrix, userTotals, projectTotals } = data;
	const grandTotal = Object.values(userTotals).reduce(
		(sum, val) => sum + val,
		0,
	);

	if (users.length === 0 || projects.length === 0) {
		return (
			<div className="text-center py-12 border rounded-lg bg-muted/20">
				<p className="text-muted-foreground">
					No data available for the selected date range.
				</p>
			</div>
		);
	}

	return (
		<div className="border rounded-lg overflow-x-auto">
			<table className="w-full min-w-max">
				<thead className="bg-muted/50">
					<tr>
						<th className="p-3 text-left font-semibold sticky left-0 bg-muted/50">
							User
						</th>
						{projects.map((project) => (
							<th
								key={project.id}
								className="p-3 text-center font-semibold min-w-[80px]"
								title={project.name}
							>
								{project.code}
							</th>
						))}
						<th className="p-3 text-center font-semibold bg-muted/30">Total</th>
					</tr>
				</thead>
				<tbody>
					{users.map((user) => {
						const name =
							[user.firstName, user.lastName].filter(Boolean).join(" ") ||
							user.email;
						const userMatrix = matrix[user.id] ?? {};

						return (
							<tr key={user.id} className="border-b hover:bg-muted/50">
								<td className="p-3 sticky left-0 bg-background">
									<div className="font-medium truncate max-w-[150px]" title={name}>
										{name}
									</div>
								</td>
								{projects.map((project) => {
									const days = userMatrix[project.id];
									return (
										<td
											key={project.id}
											className={`p-3 text-center ${days ? "font-medium" : "text-muted-foreground"}`}
										>
											{days ?? "-"}
										</td>
									);
								})}
								<td className="p-3 text-center font-semibold bg-muted/30">
									{userTotals[user.id] ?? 0}
								</td>
							</tr>
						);
					})}
				</tbody>
				<tfoot className="bg-muted/30 font-semibold">
					<tr>
						<td className="p-3 sticky left-0 bg-muted/30">Total</td>
						{projects.map((project) => (
							<td key={project.id} className="p-3 text-center">
								{projectTotals[project.id] ?? 0}
							</td>
						))}
						<td className="p-3 text-center bg-muted/50">{grandTotal}</td>
					</tr>
				</tfoot>
			</table>
		</div>
	);
}

const EMPTY_MATRIX = {
	users: [],
	projects: [],
	matrix: {},
	userTotals: {},
	projectTotals: {},
};

function ReportsPage() {
	const {
		initialUserTotals,
		initialProjectStats,
		initialMatrixData,
		defaultDateRange,
	} = Route.useLoaderData();

	const [tab, setTab] = useState<ViewTab>("matrix");
	// Form input state (not yet applied)
	const [inputDates, setInputDates] = useState<DateRange>(defaultDateRange);
	// Applied filter state (triggers queries)
	const [appliedDates, setAppliedDates] = useState<DateRange>(defaultDateRange);

	const [userTotalsQuery, projectStatsQuery, matrixQuery] = useQueries({
		queries: [
			{
				queryKey: ["admin-reports", "users", appliedDates],
				queryFn: () => getUserTotals({ data: appliedDates }).then((d) => d ?? []),
				initialData: initialUserTotals,
			},
			{
				queryKey: ["admin-reports", "projects", appliedDates],
				queryFn: () => getProjectStats({ data: appliedDates }).then((d) => d ?? []),
				initialData: initialProjectStats,
			},
			{
				queryKey: ["admin-reports", "matrix", appliedDates],
				queryFn: () => getTimesheetMatrix({ data: appliedDates }).then((d) => d ?? EMPTY_MATRIX),
				initialData: initialMatrixData,
			},
		],
	});

	const userTotals = userTotalsQuery.data ?? [];
	const projectStats = projectStatsQuery.data ?? [];
	const matrixData = matrixQuery.data ?? EMPTY_MATRIX;
	const isLoading = userTotalsQuery.isFetching || projectStatsQuery.isFetching || matrixQuery.isFetching;

	const handleApplyFilter = () => {
		setAppliedDates(inputDates);
	};

	return (
		<div className="max-w-7xl mx-auto p-6">
			<div className="mb-6">
				<h1 className="text-2xl font-bold">Reports</h1>
				<p className="text-muted-foreground">
					View aggregated timesheet data by user, project, or as a matrix.
				</p>
			</div>

			{/* Date Range Filter */}
			<div className="border rounded-lg p-4 mb-6 bg-card">
				<div className="flex flex-wrap items-end gap-4">
					<div>
						<Label htmlFor="startDate">Start Date</Label>
						<Input
							id="startDate"
							type="date"
							value={inputDates.startDate}
							onChange={(e) =>
								setInputDates((prev) => ({ ...prev, startDate: e.target.value }))
							}
							className="w-40"
						/>
					</div>
					<div>
						<Label htmlFor="endDate">End Date</Label>
						<Input
							id="endDate"
							type="date"
							value={inputDates.endDate}
							onChange={(e) =>
								setInputDates((prev) => ({ ...prev, endDate: e.target.value }))
							}
							className="w-40"
						/>
					</div>
					<Button onClick={handleApplyFilter} disabled={isLoading}>
						<Filter className="h-4 w-4 mr-2" />
						{isLoading ? "Loading..." : "Apply Filter"}
					</Button>
				</div>
			</div>

			{/* Tabs */}
			<div className="flex gap-2 mb-6">
				<TabButton
					active={tab === "users"}
					onClick={() => setTab("users")}
					icon={User}
					label="By User"
				/>
				<TabButton
					active={tab === "projects"}
					onClick={() => setTab("projects")}
					icon={BarChart3}
					label="By Project"
				/>
				<TabButton
					active={tab === "matrix"}
					onClick={() => setTab("matrix")}
					icon={Grid3X3}
					label="Matrix"
				/>
			</div>

			{/* Content */}
			{tab === "users" && <UserTotalsTable data={userTotals} />}
			{tab === "projects" && <ProjectTotalsTable data={projectStats} />}
			{tab === "matrix" && <MatrixTable data={matrixData} />}
		</div>
	);
}
