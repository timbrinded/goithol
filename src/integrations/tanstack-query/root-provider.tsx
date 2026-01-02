import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

export function getContext() {
	const queryClient = new QueryClient({
		defaultOptions: {
			queries: {
				// Retry failed queries once (not infinitely)
				retry: 1,
				// Data considered fresh for 30 seconds
				staleTime: 30 * 1000,
				// Throw errors to error boundary when no cached data exists
				// This means: first load errors → boundary, background refetch errors → silent
				throwOnError: (_error, query) =>
					typeof query.state.data === "undefined",
			},
		},
	});
	return {
		queryClient,
	};
}

export function Provider({
	children,
	queryClient,
}: {
	children: React.ReactNode;
	queryClient: QueryClient;
}) {
	return (
		<QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
	);
}
