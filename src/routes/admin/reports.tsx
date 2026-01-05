import { useQueries } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import {
	type ColumnDef,
	createColumnHelper,
	flexRender,
	getCoreRowModel,
	getSortedRowModel,
	useReactTable,
} from "@tanstack/react-table";
import { BarChart3, Filter, Grid3X3, User } from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/ui/data-table";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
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

interface UserTotalData {
	userId: string;
	email: string;
	firstName: string | null;
	lastName: string | null;
	totalDays: number;
	timesheetCount: number;
}

interface ProjectStatsData {
	projectId: number;
	projectName: string;
	projectCode: string;
	totalDays: number;
	uniqueUsers: number;
}

interface MatrixData {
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
}

export const Route = createFileRoute("/admin/reports")({
	loader: async () => {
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
			initialMatrixData: matrixData ?? EMPTY_MATRIX,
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

// User Totals columns
const userColumnHelper = createColumnHelper<UserTotalData>();
const userTotalsColumns = [
	userColumnHelper.accessor(
		(row) =>
			[row.firstName, row.lastName].filter(Boolean).join(" ") || row.email,
		{
			id: "user",
			header: "User",
			cell: ({ row }) => {
				const name =
					[row.original.firstName, row.original.lastName]
						.filter(Boolean)
						.join(" ") || row.original.email;
				return (
					<div>
						<div className="font-medium">{name}</div>
						<div className="text-xs text-muted-foreground">
							{row.original.email}
						</div>
					</div>
				);
			},
		},
	),
	userColumnHelper.accessor("timesheetCount", {
		header: "Weeks Submitted",
		meta: { headerClassName: "text-center", cellClassName: "text-center" },
	}),
	userColumnHelper.accessor("totalDays", {
		header: "Total Days",
		meta: {
			headerClassName: "text-right",
			cellClassName: "text-right font-semibold",
		},
	}),
];

// Project Stats columns
const projectColumnHelper = createColumnHelper<ProjectStatsData>();
const projectStatsColumns = [
	projectColumnHelper.accessor("projectName", {
		header: "Project",
		cell: ({ row }) => (
			<div>
				<div className="font-medium">{row.original.projectName}</div>
				<div className="text-xs text-muted-foreground">
					{row.original.projectCode}
				</div>
			</div>
		),
	}),
	projectColumnHelper.accessor("uniqueUsers", {
		header: "Unique Users",
		meta: { headerClassName: "text-center", cellClassName: "text-center" },
	}),
	projectColumnHelper.accessor("totalDays", {
		header: "Total Days",
		meta: {
			headerClassName: "text-right",
			cellClassName: "text-right font-semibold",
		},
	}),
];

function UserTotalsFooter({ data }: { data: UserTotalData[] }) {
	const totalWeeks = data.reduce((sum, u) => sum + u.timesheetCount, 0);
	const grandTotal = data.reduce((sum, u) => sum + u.totalDays, 0);
	return (
		<tr>
			<td className="p-3">Total</td>
			<td className="p-3 text-center">{totalWeeks}</td>
			<td className="p-3 text-right">{grandTotal}</td>
		</tr>
	);
}

function ProjectTotalsFooter({ data }: { data: ProjectStatsData[] }) {
	const grandTotal = data.reduce((sum, p) => sum + p.totalDays, 0);
	return (
		<tr>
			<td className="p-3">Total</td>
			<td className="p-3 text-center">-</td>
			<td className="p-3 text-right">{grandTotal}</td>
		</tr>
	);
}

// Matrix row type for TanStack Table
interface MatrixRow {
	userId: string;
	userName: string;
	values: Record<number, number>;
	total: number;
}

function MatrixTable({ data }: { data: MatrixData }) {
	const { users, projects, matrix, userTotals, projectTotals } = data;
	const grandTotal = Object.values(userTotals).reduce(
		(sum, val) => sum + val,
		0,
	);

	// Transform data for TanStack Table
	const tableData: MatrixRow[] = useMemo(
		() =>
			users.map((user) => ({
				userId: user.id,
				userName:
					[user.firstName, user.lastName].filter(Boolean).join(" ") ||
					user.email,
				values: matrix[user.id] ?? {},
				total: userTotals[user.id] ?? 0,
			})),
		[users, matrix, userTotals],
	);

	// Dynamic columns based on projects
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	const columns: ColumnDef<MatrixRow, any>[] = useMemo(() => {
		const helper = createColumnHelper<MatrixRow>();
		return [
			helper.accessor("userName", {
				header: "User",
				enableSorting: true,
				cell: ({ getValue }) => (
					<div
						className="font-medium truncate max-w-[150px]"
						title={getValue()}
					>
						{getValue()}
					</div>
				),
			}),
			...projects.map((project) =>
				helper.accessor((row) => row.values[project.id] ?? 0, {
					id: `project-${project.id}`,
					header: project.code,
					enableSorting: true,
					meta: { headerClassName: "text-center min-w-[80px]" },
					cell: ({ getValue }) => {
						const val = getValue();
						return (
							<span
								className={cn(
									"text-center block",
									val ? "font-medium" : "text-muted-foreground",
								)}
							>
								{val || "-"}
							</span>
						);
					},
				}),
			),
			helper.accessor("total", {
				header: "Total",
				meta: {
					headerClassName: "text-center bg-muted/30",
					cellClassName: "font-semibold bg-muted/30 text-center",
				},
			}),
		];
	}, [projects]);

	const table = useReactTable({
		data: tableData,
		columns,
		getCoreRowModel: getCoreRowModel(),
		getSortedRowModel: getSortedRowModel(),
	});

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
					{table.getHeaderGroups().map((headerGroup) => (
						<tr key={headerGroup.id}>
							{headerGroup.headers.map((header) => (
								<th
									key={header.id}
									className={cn(
										"p-3 text-left font-semibold",
										header.column.getCanSort() &&
											"cursor-pointer select-none hover:bg-muted/70",
										header.column.columnDef.meta?.headerClassName,
									)}
									onClick={header.column.getToggleSortingHandler()}
								>
									{header.isPlaceholder
										? null
										: flexRender(
												header.column.columnDef.header,
												header.getContext(),
											)}
								</th>
							))}
						</tr>
					))}
				</thead>
				<tbody>
					{table.getRowModel().rows.map((row) => (
						<tr key={row.id} className="border-b hover:bg-muted/50">
							{row.getVisibleCells().map((cell) => (
								<td
									key={cell.id}
									className={cn("p-3", cell.column.columnDef.meta?.cellClassName)}
								>
									{flexRender(cell.column.columnDef.cell, cell.getContext())}
								</td>
							))}
						</tr>
					))}
				</tbody>
				<tfoot className="bg-muted/30 font-semibold">
					<tr>
						<td className="p-3">Total</td>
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

const EMPTY_MATRIX: MatrixData = {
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
	const [inputDates, setInputDates] = useState<DateRange>(defaultDateRange);
	const [appliedDates, setAppliedDates] = useState<DateRange>(defaultDateRange);

	const [userTotalsQuery, projectStatsQuery, matrixQuery] = useQueries({
		queries: [
			{
				queryKey: ["admin-reports", "users", appliedDates],
				queryFn: () =>
					getUserTotals({ data: appliedDates }).then((d) => d ?? []),
				initialData: initialUserTotals,
			},
			{
				queryKey: ["admin-reports", "projects", appliedDates],
				queryFn: () =>
					getProjectStats({ data: appliedDates }).then((d) => d ?? []),
				initialData: initialProjectStats,
			},
			{
				queryKey: ["admin-reports", "matrix", appliedDates],
				queryFn: () =>
					getTimesheetMatrix({ data: appliedDates }).then(
						(d) => d ?? EMPTY_MATRIX,
					),
				initialData: initialMatrixData,
			},
		],
	});

	const userTotals = userTotalsQuery.data ?? [];
	const projectStats = projectStatsQuery.data ?? [];
	const matrixData = matrixQuery.data ?? EMPTY_MATRIX;
	const isLoading =
		userTotalsQuery.isFetching ||
		projectStatsQuery.isFetching ||
		matrixQuery.isFetching;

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
			{tab === "users" && (
				<DataTable
					columns={userTotalsColumns}
					data={userTotals}
					footer={<UserTotalsFooter data={userTotals} />}
					emptyMessage="No user data for the selected date range."
				/>
			)}
			{tab === "projects" && (
				<DataTable
					columns={projectStatsColumns}
					data={projectStats}
					footer={<ProjectTotalsFooter data={projectStats} />}
					emptyMessage="No project data for the selected date range."
				/>
			)}
			{tab === "matrix" && <MatrixTable data={matrixData} />}
		</div>
	);
}
