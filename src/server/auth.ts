import { createClerkClient } from "@clerk/backend";

/**
 * Authenticated user information extracted from Clerk session.
 */
export interface AuthUser {
	userId: string;
	email: string;
	firstName: string | null;
	lastName: string | null;
	isAdmin: boolean;
}

// Lazy-initialized Clerk client
let clerkClient: ReturnType<typeof createClerkClient> | null = null;

function getClerkClient() {
	if (!clerkClient) {
		clerkClient = createClerkClient({
			secretKey: process.env.CLERK_SECRET_KEY,
			publishableKey: process.env.VITE_CLERK_PUBLISHABLE_KEY,
		});
	}
	return clerkClient;
}

/**
 * Verify the authentication status of a request.
 * Returns the authenticated user or null if not authenticated.
 */
export async function verifyAuth(request: Request): Promise<AuthUser | null> {
	const clerk = getClerkClient();

	try {
		const requestState = await clerk.authenticateRequest(request);

		if (!requestState.isAuthenticated) {
			return null;
		}

		const auth = requestState.toAuth();
		if (!auth?.userId) {
			return null;
		}

		// Fetch full user details including metadata
		const user = await clerk.users.getUser(auth.userId);

		// Check admin status from public metadata
		const isAdmin = (user.publicMetadata?.isAdmin as boolean) ?? false;

		return {
			userId: user.id,
			email: user.emailAddresses[0]?.emailAddress ?? "",
			firstName: user.firstName,
			lastName: user.lastName,
			isAdmin,
		};
	} catch (error) {
		console.error("Auth verification failed:", error);
		return null;
	}
}

/**
 * Require authentication. Throws 401 if not authenticated.
 */
export function requireAuth(user: AuthUser | null): AuthUser {
	if (!user) {
		throw new Response("Unauthorized", { status: 401 });
	}
	return user;
}

/**
 * Require admin privileges. Throws 403 if not admin.
 */
export function requireAdmin(user: AuthUser | null): AuthUser {
	const authedUser = requireAuth(user);
	if (!authedUser.isAdmin) {
		throw new Response("Forbidden - Admin access required", { status: 403 });
	}
	return authedUser;
}

/**
 * Helper to get authenticated user from request, throwing if not authenticated.
 * Combines verifyAuth and requireAuth for convenience.
 */
export async function getAuthenticatedUser(
	request: Request,
): Promise<AuthUser> {
	const user = await verifyAuth(request);
	return requireAuth(user);
}

/**
 * Helper to get admin user from request, throwing if not admin.
 * Combines verifyAuth and requireAdmin for convenience.
 */
export async function getAdminUser(request: Request): Promise<AuthUser> {
	const user = await verifyAuth(request);
	return requireAdmin(user);
}
