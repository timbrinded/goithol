import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { getDb } from "@/db";
import { CreateProjectSchema, type Project } from "@/schemas/timesheet";
import { requireAdmin, requireAuth, verifyAuth } from "./auth";

/**
 * Get all active projects.
 * Requires authentication.
 */
export const getProjects = createServerFn({ method: "GET" }).handler(
	async (): Promise<Project[]> => {
		const request = getRequest();
		requireAuth(await verifyAuth(request));

		const db = getDb();
		const projects = db
			.query(
				`SELECT id, name, code, is_active as isActive
			 FROM projects
			 WHERE is_active = 1
			 ORDER BY name`,
			)
			.all() as Array<{
			id: number;
			name: string;
			code: string;
			isActive: number;
		}>;

		return projects.map((p) => ({
			id: p.id,
			name: p.name,
			code: p.code,
			isActive: Boolean(p.isActive),
		}));
	},
);

/**
 * Get all projects including inactive (admin only).
 */
export const getAllProjects = createServerFn({ method: "GET" }).handler(
	async (): Promise<Project[]> => {
		const request = getRequest();
		requireAdmin(await verifyAuth(request));

		const db = getDb();
		const projects = db
			.query(
				`SELECT id, name, code, is_active as isActive
				 FROM projects
				 ORDER BY name`,
			)
			.all() as Array<{
			id: number;
			name: string;
			code: string;
			isActive: number;
		}>;

		return projects.map((p) => ({
			id: p.id,
			name: p.name,
			code: p.code,
			isActive: Boolean(p.isActive),
		}));
	},
);

/**
 * Create a new project (admin only).
 */
export const createProject = createServerFn({ method: "POST" })
	.inputValidator((data: unknown) => CreateProjectSchema.parse(data))
	.handler(async ({ data }): Promise<Project> => {
		const request = getRequest();
		requireAdmin(await verifyAuth(request));

		const db = getDb();
		const result = db.run("INSERT INTO projects (name, code) VALUES (?, ?)", [
			data.name,
			data.code,
		]);

		return {
			id: Number(result.lastInsertRowid),
			name: data.name,
			code: data.code,
			isActive: true,
		};
	});

/**
 * Update a project (admin only).
 */
export const updateProject = createServerFn({ method: "POST" })
	.inputValidator((data: unknown) => {
		const parsed = data as {
			id: number;
			name: string;
			code: string;
			isActive?: boolean;
		};
		if (!parsed.id || !parsed.name || !parsed.code) {
			throw new Error("Invalid project data");
		}
		return parsed;
	})
	.handler(async ({ data }): Promise<Project> => {
		const request = getRequest();
		requireAdmin(await verifyAuth(request));

		const db = getDb();
		db.run(
			"UPDATE projects SET name = ?, code = ?, is_active = ? WHERE id = ?",
			[data.name, data.code, data.isActive !== false ? 1 : 0, data.id],
		);

		return {
			id: data.id,
			name: data.name,
			code: data.code,
			isActive: data.isActive !== false,
		};
	});

/**
 * Deactivate a project (admin only).
 * We don't delete projects to preserve historical data.
 */
export const deactivateProject = createServerFn({ method: "POST" })
	.inputValidator((data: unknown) => {
		const parsed = data as { id: number };
		if (!parsed.id) throw new Error("Project ID required");
		return parsed;
	})
	.handler(async ({ data }): Promise<{ success: boolean }> => {
		const request = getRequest();
		requireAdmin(await verifyAuth(request));

		const db = getDb();
		db.run("UPDATE projects SET is_active = 0 WHERE id = ?", [data.id]);

		return { success: true };
	});
