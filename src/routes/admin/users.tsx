import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Loader2, Shield, ShieldOff, User } from "lucide-react";
import { getAllUsers, setUserAdmin } from "@/server/admin";

export const Route = createFileRoute("/admin/users")({
	component: AdminUsersPage,
});

function AdminUsersPage() {
	const queryClient = useQueryClient();

	// Use select to ensure array
	const { data: users = [], isLoading } = useQuery({
		queryKey: ["allUsers"],
		queryFn: () => getAllUsers(),
		select: (data) => (Array.isArray(data) ? data : []),
	});

	const toggleAdminMutation = useMutation({
		mutationFn: (data: { userId: string; isAdmin: boolean }) =>
			setUserAdmin({ data }),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["allUsers"] });
		},
	});

	if (isLoading) {
		return (
			<div className="flex items-center justify-center min-h-[400px]">
				<Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
			</div>
		);
	}

	const adminUsers = users.filter((u) => u.isAdmin);
	const regularUsers = users.filter((u) => !u.isAdmin);

	return (
		<div>
			<div className="mb-6">
				<h1 className="text-2xl font-bold">User Management</h1>
				<p className="text-muted-foreground">
					Manage admin permissions for users in the system.
				</p>
			</div>

			{users.length === 0 ? (
				<div className="text-center py-12 border rounded-lg bg-muted/20">
					<p className="text-muted-foreground">
						No users have logged in yet. Users are synced when they first sign
						in.
					</p>
				</div>
			) : (
				<>
					{adminUsers.length > 0 && (
						<div className="mb-6">
							<h2 className="text-lg font-semibold mb-3 flex items-center gap-2">
								<Shield className="h-5 w-5 text-primary" />
								Administrators ({adminUsers.length})
							</h2>
							<div className="border rounded-lg overflow-hidden">
								<table className="w-full">
									<thead className="bg-muted/50">
										<tr>
											<th className="p-3 text-left font-semibold">User</th>
											<th className="p-3 text-left font-semibold">Email</th>
											<th className="p-3 text-left font-semibold">Joined</th>
											<th className="p-3 text-right font-semibold">Actions</th>
										</tr>
									</thead>
									<tbody>
										{adminUsers.map((user) => {
											const userName =
												[user.firstName, user.lastName]
													.filter(Boolean)
													.join(" ") || "Unknown";
											return (
												<tr
													key={user.id}
													className="border-b hover:bg-muted/50"
												>
													<td className="p-3">
														<div className="flex items-center gap-2">
															<div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center">
																<Shield className="h-4 w-4 text-primary" />
															</div>
															<span className="font-medium">{userName}</span>
														</div>
													</td>
													<td className="p-3 text-muted-foreground">
														{user.email}
													</td>
													<td className="p-3 text-sm text-muted-foreground">
														{new Date(user.createdAt).toLocaleDateString(
															"en-GB",
														)}
													</td>
													<td className="p-3 text-right">
														<button
															type="button"
															onClick={() =>
																toggleAdminMutation.mutate({
																	userId: user.id,
																	isAdmin: false,
																})
															}
															disabled={toggleAdminMutation.isPending}
															className="inline-flex items-center gap-1 px-3 py-1.5 text-sm border border-red-200 text-red-600 rounded-lg hover:bg-red-50"
														>
															<ShieldOff className="h-4 w-4" />
															Remove Admin
														</button>
													</td>
												</tr>
											);
										})}
									</tbody>
								</table>
							</div>
						</div>
					)}

					{regularUsers.length > 0 && (
						<div>
							<h2 className="text-lg font-semibold mb-3 flex items-center gap-2">
								<User className="h-5 w-5 text-muted-foreground" />
								Regular Users ({regularUsers.length})
							</h2>
							<div className="border rounded-lg overflow-hidden">
								<table className="w-full">
									<thead className="bg-muted/50">
										<tr>
											<th className="p-3 text-left font-semibold">User</th>
											<th className="p-3 text-left font-semibold">Email</th>
											<th className="p-3 text-left font-semibold">Joined</th>
											<th className="p-3 text-right font-semibold">Actions</th>
										</tr>
									</thead>
									<tbody>
										{regularUsers.map((user) => {
											const userName =
												[user.firstName, user.lastName]
													.filter(Boolean)
													.join(" ") || "Unknown";
											return (
												<tr
													key={user.id}
													className="border-b hover:bg-muted/50"
												>
													<td className="p-3">
														<div className="flex items-center gap-2">
															<div className="h-8 w-8 rounded-full bg-muted flex items-center justify-center">
																<User className="h-4 w-4 text-muted-foreground" />
															</div>
															<span className="font-medium">{userName}</span>
														</div>
													</td>
													<td className="p-3 text-muted-foreground">
														{user.email}
													</td>
													<td className="p-3 text-sm text-muted-foreground">
														{new Date(user.createdAt).toLocaleDateString(
															"en-GB",
														)}
													</td>
													<td className="p-3 text-right">
														<button
															type="button"
															onClick={() =>
																toggleAdminMutation.mutate({
																	userId: user.id,
																	isAdmin: true,
																})
															}
															disabled={toggleAdminMutation.isPending}
															className="inline-flex items-center gap-1 px-3 py-1.5 text-sm border border-primary/20 text-primary rounded-lg hover:bg-primary/5"
														>
															<Shield className="h-4 w-4" />
															Make Admin
														</button>
													</td>
												</tr>
											);
										})}
									</tbody>
								</table>
							</div>
						</div>
					)}
				</>
			)}

			<div className="mt-6 p-4 bg-muted/20 rounded-lg text-sm text-muted-foreground">
				<p>
					<strong>Note:</strong> Admin status is stored in both the local
					database and Clerk's public metadata. Changes here update the local
					database. For full integration, Clerk webhooks should sync admin
					status changes.
				</p>
			</div>
		</div>
	);
}
