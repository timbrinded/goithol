import { createClerkClient } from "@clerk/backend";
import { redirect } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { getDevUser, isDevAuthEnabled } from "./dev-auth";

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
 * In dev mode with VITE_DEV_AUTH_BYPASS=true, returns mock user.
 */
export async function verifyAuth(request: Request): Promise<AuthUser | null> {
	// DEV MODE CHECK - compile-time disabled in production
	if (isDevAuthEnabled()) {
		const devUser = getDevUser();
		if (devUser) {
			console.log("[DEV AUTH] Using mock user:", devUser.email);
			return devUser;
		}
	}

	const clerk = getClerkClient();

	try {
		// Create a minimal request with just headers to avoid "ReadableStream already used" errors
		// Clerk only needs headers (cookies, authorization) for auth verification
		const authRequest = new Request(request.url, {
			method: request.method,
			headers: request.headers,
		});
		const requestState = await clerk.authenticateRequest(authRequest);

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

/**
 * Server function to get current user for route loaders.
 * Returns user data or throws redirect to home if not authenticated.
 * This is lightweight (no DB sync) for use in beforeLoad hooks.
 */
export const getCurrentUser = createServerFn({ method: "GET" }).handler(
	async (): Promise<AuthUser> => {
		const request = getRequest();
		const user = await verifyAuth(request);
		if (!user) {
			throw redirect({ to: "/" });
		}
		return user;
	},
);
