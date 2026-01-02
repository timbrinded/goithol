import { createFileRoute, Link, Outlet, redirect } from "@tanstack/react-router";
import {
	AlertTriangle,
	BarChart3,
	Briefcase,
	Download,
	LayoutDashboard,
	List,
	Users,
} from "lucide-react";
import { getCurrentUser } from "@/server/auth";
import { syncCurrentUser } from "@/server/users";

export const Route = createFileRoute("/admin")({
	// Auth + admin check - runs first, redirects if not admin
	beforeLoad: async () => {
		const user = await getCurrentUser();
		if (!user.isAdmin) {
			throw redirect({ to: "/" });
		}
		return { user };
	},

	// Sync user to DB (fire-and-forget)
	loader: async () => {
		syncCurrentUser();
		return {};
	},

	component: AdminLayout,
});

const navItems = [
	{ to: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
	{ to: "/admin/timesheets", label: "Timesheets", icon: List },
	{ to: "/admin/reports", label: "Reports", icon: BarChart3 },
	{ to: "/admin/missing", label: "Missing", icon: AlertTriangle },
	{ to: "/admin/projects", label: "Projects", icon: Briefcase },
	{ to: "/admin/users", label: "Users", icon: Users },
	{ to: "/admin/export", label: "Export", icon: Download },
];

function AdminLayout() {
	return (
		<div className="min-h-screen">
			{/* Admin Navigation */}
			<nav className="border-b bg-muted/30">
				<div className="max-w-7xl mx-auto px-4">
					<div className="flex items-center gap-1 overflow-x-auto py-2">
						{navItems.map(({ to, label, icon: Icon, exact }) => (
							<Link
								key={to}
								to={to}
								activeOptions={{ exact }}
								className="flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition-colors whitespace-nowrap"
								activeProps={{
									className:
										"flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium bg-primary text-primary-foreground whitespace-nowrap",
								}}
							>
								<Icon className="h-4 w-4" />
								{label}
							</Link>
						))}
					</div>
				</div>
			</nav>

			{/* Page Content */}
			<Outlet />
		</div>
	);
}
