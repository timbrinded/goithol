import { useUser } from "@clerk/clerk-react";
import { Link } from "@tanstack/react-router";
import { Settings } from "lucide-react";

const DEV_AUTH_BYPASS = import.meta.env.VITE_DEV_AUTH_BYPASS === "true";
const IS_DEV = import.meta.env.DEV;

interface AdminNavLinkProps {
	onNavigate: () => void;
}

/**
 * Admin nav link that only renders for admin users.
 * In dev bypass mode: always shows (no Clerk context available).
 * In production: uses Clerk's useUser to check publicMetadata.isAdmin.
 */
export function AdminNavLink({ onNavigate }: AdminNavLinkProps) {
	// Dev bypass mode: show admin link (mock user is always admin)
	if (IS_DEV && DEV_AUTH_BYPASS) {
		return <AdminLinkUI onNavigate={onNavigate} />;
	}

	// Production mode: check Clerk auth
	return <ClerkAdminLink onNavigate={onNavigate} />;
}

/**
 * The actual link UI - extracted to avoid duplication.
 */
function AdminLinkUI({ onNavigate }: AdminNavLinkProps) {
	return (
		<Link
			to="/admin"
			onClick={onNavigate}
			className="flex items-center gap-3 p-3 rounded-lg hover:bg-gray-800 transition-colors mb-2"
			activeProps={{
				className:
					"flex items-center gap-3 p-3 rounded-lg bg-cyan-600 hover:bg-cyan-700 transition-colors mb-2",
			}}
		>
			<Settings size={20} />
			<span className="font-medium">Admin</span>
		</Link>
	);
}

/**
 * Clerk-aware admin link that checks user metadata.
 * Only renders when ClerkProvider is present (non-bypass mode).
 */
function ClerkAdminLink({ onNavigate }: AdminNavLinkProps) {
	const { user, isSignedIn } = useUser();
	const isAdmin = isSignedIn && user?.publicMetadata?.isAdmin === true;

	if (!isAdmin) {
		return null;
	}

	return <AdminLinkUI onNavigate={onNavigate} />;
}
