import type { AuthUser } from "./auth";

/**
 * Dev mode authentication bypass.
 * SECURITY: This is compile-time disabled in production.
 * The IS_DEV_AUTH_ENABLED check ensures this code path is never taken in production builds.
 */

const IS_DEV_AUTH_ENABLED =
	process.env.NODE_ENV === "development" &&
	process.env.VITE_DEV_AUTH_BYPASS === "true";

/**
 * Predefined dev users for consistent testing.
 */
export const DEV_USERS = {
	regular: {
		userId: "dev_user_regular",
		email: "dev.user@example.com",
		firstName: "Dev",
		lastName: "User",
		isAdmin: false,
	},
	admin: {
		userId: "dev_user_admin",
		email: "dev.admin@example.com",
		firstName: "Dev",
		lastName: "Admin",
		isAdmin: true,
	},
} as const satisfies Record<string, AuthUser>;

// Default to admin for full feature testing during development
let currentDevUser: keyof typeof DEV_USERS = "admin";

/**
 * Check if dev auth bypass is enabled.
 * Returns false in production regardless of env vars.
 */
export function isDevAuthEnabled(): boolean {
	return IS_DEV_AUTH_ENABLED;
}

/**
 * Get the current mock user for dev mode.
 * Returns null if dev auth is not enabled.
 */
export function getDevUser(): AuthUser | null {
	if (!IS_DEV_AUTH_ENABLED) {
		return null;
	}
	return DEV_USERS[currentDevUser];
}

/**
 * Switch the dev user (for testing different roles).
 * Only works in dev mode.
 */
export function setDevUser(user: keyof typeof DEV_USERS): void {
	if (!IS_DEV_AUTH_ENABLED) {
		console.warn("setDevUser called but dev auth is not enabled");
		return;
	}
	currentDevUser = user;
	console.log(`[DEV AUTH] Switched to ${user} user`);
}

/**
 * Get the current dev user role.
 */
export function getCurrentDevUserRole(): keyof typeof DEV_USERS | null {
	if (!IS_DEV_AUTH_ENABLED) {
		return null;
	}
	return currentDevUser;
}
