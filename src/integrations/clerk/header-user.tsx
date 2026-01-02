import {
	SignedIn,
	SignedOut,
	SignInButton,
	UserButton,
} from "@clerk/clerk-react";
import { Shield } from "lucide-react";

const DEV_AUTH_BYPASS = import.meta.env.VITE_DEV_AUTH_BYPASS === "true";
const IS_DEV = import.meta.env.DEV;

export default function HeaderUser() {
	// In dev mode with bypass, show mock user indicator
	if (IS_DEV && DEV_AUTH_BYPASS) {
		return (
			<div className="flex items-center gap-2 px-3 py-1.5 bg-yellow-500/20 rounded-lg border border-yellow-500/50">
				<Shield className="h-4 w-4 text-yellow-500" />
				<span className="text-sm font-mono text-yellow-500">DEV ADMIN</span>
			</div>
		);
	}

	return (
		<>
			<SignedIn>
				<UserButton />
			</SignedIn>
			<SignedOut>
				<SignInButton />
			</SignedOut>
		</>
	);
}
