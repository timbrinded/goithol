import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";

interface ErrorFallbackProps {
	error: Error;
	onRetry: () => void;
}

export function ErrorFallback({ error, onRetry }: ErrorFallbackProps) {
	// Check for specific error types
	const isAuthError = error?.message?.includes("Unauthorized");
	const isForbidden = error?.message?.includes("Forbidden");

	if (isAuthError) {
		return (
			<div className="flex flex-col items-center justify-center min-h-[400px] p-6 text-center">
				<AlertTriangle className="h-12 w-12 text-yellow-500 mb-4" />
				<h2 className="text-xl font-semibold mb-2">Please Sign In</h2>
				<p className="text-muted-foreground mb-4">
					You need to be signed in to access this page.
				</p>
				<Button onClick={onRetry}>Try again</Button>
			</div>
		);
	}

	if (isForbidden) {
		return (
			<div className="flex flex-col items-center justify-center min-h-[400px] p-6 text-center">
				<AlertTriangle className="h-12 w-12 text-red-500 mb-4" />
				<h2 className="text-xl font-semibold mb-2">Access Denied</h2>
				<p className="text-muted-foreground mb-4">
					You don't have permission to access this page.
				</p>
				<Button onClick={onRetry}>Try again</Button>
			</div>
		);
	}

	return (
		<div className="flex flex-col items-center justify-center min-h-[400px] p-6 text-center">
			<AlertTriangle className="h-12 w-12 text-red-500 mb-4" />
			<h2 className="text-xl font-semibold text-red-600 mb-2">
				Something went wrong
			</h2>
			<p className="text-muted-foreground mb-4">
				There was an error loading this page.
			</p>
			{process.env.NODE_ENV === "development" && (
				<pre className="text-xs text-left bg-muted p-4 rounded mb-4 max-w-md overflow-auto">
					{error?.message}
				</pre>
			)}
			<Button onClick={onRetry}>Try again</Button>
		</div>
	);
}
