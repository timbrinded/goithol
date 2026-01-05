import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { createColumnHelper } from "@tanstack/react-table";
import { Shield, ShieldOff, User } from "lucide-react";
import { DataTable } from "@/components/ui/data-table";
import { getAllUsers, setUserAdmin } from "@/server/admin";

interface UserData {
	id: string;
	email: string;
	firstName: string | null;
	lastName: string | null;
	isAdmin: boolean;
	createdAt: string;
}

export const Route = createFileRoute("/admin/users")({
	loader: async () => {
		const users = await getAllUsers();
		return { users: Array.isArray(users) ? users : [] };
	},
	component: AdminUsersPage,
});

const columnHelper = createColumnHelper<UserData>();

function createUserColumns(
	onToggleAdmin: (userId: string, isAdmin: boolean) => void,
	isPending: boolean,
	isAdminTable: boolean,
) {
	return [
		columnHelper.accessor(
			(row) =>
				[row.firstName, row.lastName].filter(Boolean).join(" ") || "Unknown",
			{
				id: "name",
				header: "User",
				cell: ({ getValue }) => (
					<div className="flex items-center gap-2">
						<div
							className={`h-8 w-8 rounded-full flex items-center justify-center ${
								isAdminTable ? "bg-primary/10" : "bg-muted"
							}`}
						>
							{isAdminTable ? (
								<Shield className="h-4 w-4 text-primary" />
							) : (
								<User className="h-4 w-4 text-muted-foreground" />
							)}
						</div>
						<span className="font-medium">{getValue()}</span>
					</div>
				),
			},
		),
		columnHelper.accessor("email", {
			header: "Email",
			meta: { cellClassName: "text-muted-foreground" },
		}),
		columnHelper.accessor("createdAt", {
			header: "Joined",
			cell: ({ getValue }) =>
				new Date(getValue()).toLocaleDateString("en-GB"),
			meta: { cellClassName: "text-sm text-muted-foreground" },
		}),
		columnHelper.display({
			id: "actions",
			header: "Actions",
			meta: { headerClassName: "text-right", cellClassName: "text-right" },
			enableSorting: false,
			cell: ({ row }) =>
				isAdminTable ? (
					<button
						type="button"
						onClick={() => onToggleAdmin(row.original.id, false)}
						disabled={isPending}
						className="inline-flex items-center gap-1 px-3 py-1.5 text-sm border border-red-200 text-red-600 rounded-lg hover:bg-red-50"
					>
						<ShieldOff className="h-4 w-4" />
						Remove Admin
					</button>
				) : (
					<button
						type="button"
						onClick={() => onToggleAdmin(row.original.id, true)}
						disabled={isPending}
						className="inline-flex items-center gap-1 px-3 py-1.5 text-sm border border-primary/20 text-primary rounded-lg hover:bg-primary/5"
					>
						<Shield className="h-4 w-4" />
						Make Admin
					</button>
				),
		}),
	];
}

function AdminUsersPage() {
	const queryClient = useQueryClient();
	const { users } = Route.useLoaderData();

	const toggleAdminMutation = useMutation({
		mutationFn: (data: { userId: string; isAdmin: boolean }) =>
			setUserAdmin({ data }),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["allUsers"] });
		},
	});

	const handleToggleAdmin = (userId: string, isAdmin: boolean) => {
		toggleAdminMutation.mutate({ userId, isAdmin });
	};

	const adminUsers = users.filter((u) => u.isAdmin);
	const regularUsers = users.filter((u) => !u.isAdmin);

	const adminColumns = createUserColumns(
		handleToggleAdmin,
		toggleAdminMutation.isPending,
		true,
	);
	const userColumns = createUserColumns(
		handleToggleAdmin,
		toggleAdminMutation.isPending,
		false,
	);

	return (
		<div className="max-w-6xl mx-auto p-6">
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
							<DataTable columns={adminColumns} data={adminUsers} />
						</div>
					)}

					{regularUsers.length > 0 && (
						<div>
							<h2 className="text-lg font-semibold mb-3 flex items-center gap-2">
								<User className="h-5 w-5 text-muted-foreground" />
								Regular Users ({regularUsers.length})
							</h2>
							<DataTable columns={userColumns} data={regularUsers} />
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
