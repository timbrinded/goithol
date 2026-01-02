import { ClerkProvider } from "@clerk/clerk-react";

const PUBLISHABLE_KEY = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY as
	| string
	| undefined;
const DEV_AUTH_BYPASS = import.meta.env.VITE_DEV_AUTH_BYPASS === "true";
const IS_DEV = import.meta.env.DEV;

export default function AppClerkProvider({
	children,
}: {
	children: React.ReactNode;
}) {
	// In dev mode with bypass, skip Clerk entirely on client
	if (IS_DEV && DEV_AUTH_BYPASS) {
		console.log("[DEV MODE] Clerk bypassed - using mock auth");
		return <>{children}</>;
	}

	if (!PUBLISHABLE_KEY) {
		throw new Error("Add your Clerk Publishable Key to the .env.local file");
	}

	return (
		<ClerkProvider publishableKey={PUBLISHABLE_KEY} afterSignOutUrl="/">
			{children}
		</ClerkProvider>
	);
}
