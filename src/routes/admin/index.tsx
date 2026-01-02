import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import {
	AlertTriangle,
	Briefcase,
	Calendar,
	Loader2,
	Users,
} from "lucide-react";
import { getDashboardStats } from "@/server/admin";

export const Route = createFileRoute("/admin/")({
	component: AdminDashboard,
});

function StatCard({
	title,
	value,
	icon: Icon,
	className,
}: {
	title: string;
	value: number | string;
	icon: React.ComponentType<{ className?: string }>;
	className?: string;
}) {
	return (
		<div className={`p-6 rounded-lg border bg-card ${className}`}>
			<div className="flex items-center justify-between">
				<div>
					<p className="text-sm text-muted-foreground">{title}</p>
					<p className="text-3xl font-bold mt-1">{value}</p>
				</div>
				<Icon className="h-10 w-10 text-muted-foreground" />
			</div>
		</div>
	);
}

function AdminDashboard() {
	const { data: stats, isLoading } = useQuery({
		queryKey: ["adminDashboardStats"],
		queryFn: () => getDashboardStats(),
	});

	if (isLoading) {
		return (
			<div className="flex items-center justify-center min-h-[400px]">
				<Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
			</div>
		);
	}

	return (
		<div className="max-w-6xl mx-auto p-6">
			<div className="mb-8">
				<h1 className="text-3xl font-bold">Admin Dashboard</h1>
				<p className="text-muted-foreground mt-1">
					Overview of timesheet submissions and system status.
				</p>
			</div>

			{/* Stats Grid */}
			<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
				<StatCard
					title="Total Users"
					value={stats?.totalUsers ?? 0}
					icon={Users}
				/>
				<StatCard
					title="Total Timesheets"
					value={stats?.totalTimesheets ?? 0}
					icon={Calendar}
				/>
				<StatCard
					title="Missing This Week"
					value={stats?.missingThisWeek ?? 0}
					icon={AlertTriangle}
					className={stats?.missingThisWeek ? "border-yellow-500" : ""}
				/>
				<StatCard
					title="Active Projects"
					value={stats?.topProjects?.length ?? 0}
					icon={Briefcase}
				/>
			</div>

			{/* Top Projects */}
			{stats?.topProjects && stats.topProjects.length > 0 && (
				<div className="border rounded-lg p-6 bg-card">
					<h2 className="text-xl font-semibold mb-4">Top Projects by Days</h2>
					<div className="space-y-3">
						{stats.topProjects.map((project, index) => (
							<div
								key={project.name}
								className="flex items-center justify-between py-2 border-b last:border-0"
							>
								<div className="flex items-center gap-3">
									<span className="text-muted-foreground w-6">
										{index + 1}.
									</span>
									<span className="font-medium">{project.name}</span>
								</div>
								<span className="font-semibold">{project.totalDays} days</span>
							</div>
						))}
					</div>
				</div>
			)}

			{/* Quick Links */}
			<div className="mt-8 text-sm text-muted-foreground">
				<p>
					More admin features coming soon: View all timesheets, missing
					submissions panel, user management, and CSV export.
				</p>
			</div>
		</div>
	);
}
