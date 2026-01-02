import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import {
	AlertTriangle,
	Briefcase,
	Calendar,
	Settings,
	Users,
} from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getDashboardStats } from "@/server/admin";
import { getFutureWeeksAllowed, setSetting, SETTINGS } from "@/server/settings";

export const Route = createFileRoute("/admin/")({
	loader: async () => {
		const [stats, futureWeeksAllowed] = await Promise.all([
			getDashboardStats(),
			getFutureWeeksAllowed(),
		]);
		return { stats, futureWeeksAllowed };
	},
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

function SettingsCard({
	initialFutureWeeks,
}: {
	initialFutureWeeks: number;
}) {
	const [futureWeeks, setFutureWeeks] = useState(initialFutureWeeks);
	const [saved, setSaved] = useState(false);
	const queryClient = useQueryClient();

	const mutation = useMutation({
		mutationFn: async (value: number) => {
			await setSetting({
				data: { key: SETTINGS.FUTURE_WEEKS_ALLOWED, value: String(value) },
			});
		},
		onSuccess: () => {
			setSaved(true);
			queryClient.invalidateQueries({ queryKey: ["settings"] });
			setTimeout(() => setSaved(false), 2000);
		},
	});

	const handleSave = () => {
		mutation.mutate(futureWeeks);
	};

	return (
		<div className="border rounded-lg p-6 bg-card">
			<div className="flex items-center gap-2 mb-4">
				<Settings className="h-5 w-5" />
				<h2 className="text-xl font-semibold">Settings</h2>
			</div>

			<div className="space-y-4">
				<div className="flex items-center gap-4">
					<div className="flex-1">
						<Label htmlFor="futureWeeks">Future weeks allowed</Label>
						<p className="text-sm text-muted-foreground">
							How many weeks ahead users can submit timesheets (0 = current week
							only)
						</p>
					</div>
					<div className="flex items-center gap-2">
						<Input
							id="futureWeeks"
							type="number"
							min={0}
							max={4}
							value={futureWeeks}
							onChange={(e) =>
								setFutureWeeks(Number.parseInt(e.target.value, 10) || 0)
							}
							className="w-20"
						/>
						<Button
							onClick={handleSave}
							disabled={mutation.isPending || futureWeeks === initialFutureWeeks}
							size="sm"
						>
							{mutation.isPending ? "Saving..." : saved ? "Saved!" : "Save"}
						</Button>
					</div>
				</div>
			</div>
		</div>
	);
}

function AdminDashboard() {
	const { stats, futureWeeksAllowed } = Route.useLoaderData();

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

			{/* Settings */}
			<div className="mt-8">
				<SettingsCard initialFutureWeeks={futureWeeksAllowed} />
			</div>
		</div>
	);
}
