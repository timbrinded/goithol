import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Outlet } from "@tanstack/react-router";
import { AlertCircle, Loader2, Shield } from "lucide-react";
import { syncCurrentUser } from "@/server/users";

export const Route = createFileRoute("/admin")({
	component: AdminLayout,
});

function AdminLayout() {
	// Check if user is admin
	const { data: user, isLoading } = useQuery({
		queryKey: ["currentUser"],
		queryFn: () => syncCurrentUser(),
	});

	if (isLoading) {
		return (
			<div className="flex items-center justify-center min-h-[400px]">
				<Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
			</div>
		);
	}

	if (!user) {
		return (
			<div className="max-w-2xl mx-auto p-6 text-center">
				<Shield className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
				<h1 className="text-2xl font-bold mb-4">Please Sign In</h1>
				<p className="text-muted-foreground">
					You need to be signed in to access the admin area.
				</p>
			</div>
		);
	}

	if (!user.isAdmin) {
		return (
			<div className="max-w-2xl mx-auto p-6 text-center">
				<AlertCircle className="h-12 w-12 mx-auto text-red-500 mb-4" />
				<h1 className="text-2xl font-bold mb-4">Access Denied</h1>
				<p className="text-muted-foreground">
					You do not have admin privileges. Contact an administrator if you
					believe this is an error.
				</p>
			</div>
		);
	}

	return (
		<div className="min-h-screen">
			<Outlet />
		</div>
	);
}
