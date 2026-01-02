import { ClerkProvider } from "@clerk/clerk-react";

const PUBLISHABLE_KEY = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY as
	| string
	| undefined;
if (!PUBLISHABLE_KEY) {
	throw new Error("Add your Clerk Publishable Key to the .env.local file");
}
// After the check above, PUBLISHABLE_KEY is guaranteed to be a string
const publishableKey: string = PUBLISHABLE_KEY;

export default function AppClerkProvider({
	children,
}: {
	children: React.ReactNode;
}) {
	return (
		<ClerkProvider publishableKey={publishableKey} afterSignOutUrl="/">
			{children}
		</ClerkProvider>
	);
}
