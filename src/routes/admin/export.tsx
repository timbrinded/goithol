import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Download, FileSpreadsheet, Loader2 } from "lucide-react";
import { useId, useState } from "react";
import { exportTimesheetsCSV } from "@/server/admin";
import { getProjects } from "@/server/projects";

export const Route = createFileRoute("/admin/export")({
	component: AdminExportPage,
});

function getDefaultDateRange() {
	const end = new Date();
	const start = new Date();
	start.setMonth(start.getMonth() - 1);

	return {
		startDate: start.toISOString().split("T")[0],
		endDate: end.toISOString().split("T")[0],
	};
}

function downloadCSV(data: Array<Record<string, unknown>>, filename: string) {
	if (data.length === 0) {
		alert("No data to export");
		return;
	}

	const headers = Object.keys(data[0]);
	const csvRows = [
		headers.join(","),
		...data.map((row) =>
			headers
				.map((h) => {
					const val = row[h];
					if (val === null || val === undefined) return "";
					const str = String(val);
					// Escape quotes and wrap in quotes if contains comma, newline, or quote
					if (str.includes(",") || str.includes("\n") || str.includes('"')) {
						return `"${str.replace(/"/g, '""')}"`;
					}
					return str;
				})
				.join(","),
		),
	];

	const csvContent = csvRows.join("\n");
	const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
	const url = URL.createObjectURL(blob);

	const link = document.createElement("a");
	link.href = url;
	link.download = filename;
	document.body.appendChild(link);
	link.click();
	document.body.removeChild(link);
	URL.revokeObjectURL(url);
}

function AdminExportPage() {
	const id = useId();
	const startDateId = `${id}-startDate`;
	const endDateId = `${id}-endDate`;
	const projectId_ = `${id}-project`;

	const defaults = getDefaultDateRange();
	const [startDate, setStartDate] = useState(defaults.startDate);
	const [endDate, setEndDate] = useState(defaults.endDate);
	const [projectId, setProjectId] = useState<number | undefined>(undefined);
	const [isExporting, setIsExporting] = useState(false);

	// Use select to ensure array
	const { data: projects = [] } = useQuery({
		queryKey: ["projects"],
		queryFn: () => getProjects(),
		select: (data) => (Array.isArray(data) ? data : []),
	});

	const handleExport = async () => {
		setIsExporting(true);
		try {
			const data = await exportTimesheetsCSV({
				data: {
					startDate: startDate || undefined,
					endDate: endDate || undefined,
					projectId,
				},
			});

			const filename = `timesheets_${startDate || "all"}_to_${endDate || "all"}.csv`;
			downloadCSV(data, filename);
		} catch (error) {
			console.error("Export failed:", error);
			alert("Failed to export data. Please try again.");
		} finally {
			setIsExporting(false);
		}
	};

	return (
		<div>
			<div className="mb-6">
				<h1 className="text-2xl font-bold">Export Data</h1>
				<p className="text-muted-foreground">
					Export timesheet data to CSV for external analysis or reporting.
				</p>
			</div>

			<div className="max-w-lg">
				<div className="border rounded-lg p-6 bg-card">
					<div className="flex items-center gap-3 mb-6">
						<div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center">
							<FileSpreadsheet className="h-6 w-6 text-primary" />
						</div>
						<div>
							<h2 className="font-semibold">Timesheet Export</h2>
							<p className="text-sm text-muted-foreground">
								Export all timesheet entries to CSV
							</p>
						</div>
					</div>

					<div className="space-y-4">
						<div className="grid grid-cols-2 gap-4">
							<div>
								<label
									htmlFor={startDateId}
									className="block text-sm font-medium mb-1"
								>
									Start Date
								</label>
								<input
									id={startDateId}
									type="date"
									value={startDate}
									onChange={(e) => setStartDate(e.target.value)}
									className="w-full px-3 py-2 border rounded-lg"
								/>
							</div>
							<div>
								<label
									htmlFor={endDateId}
									className="block text-sm font-medium mb-1"
								>
									End Date
								</label>
								<input
									id={endDateId}
									type="date"
									value={endDate}
									onChange={(e) => setEndDate(e.target.value)}
									className="w-full px-3 py-2 border rounded-lg"
								/>
							</div>
						</div>

						<div>
							<label
								htmlFor={projectId_}
								className="block text-sm font-medium mb-1"
							>
								Project (Optional)
							</label>
							<select
								id={projectId_}
								value={projectId ?? ""}
								onChange={(e) =>
									setProjectId(
										e.target.value ? Number(e.target.value) : undefined,
									)
								}
								className="w-full px-3 py-2 border rounded-lg"
							>
								<option value="">All Projects</option>
								{projects.map((p) => (
									<option key={p.id} value={p.id}>
										{p.code} - {p.name}
									</option>
								))}
							</select>
						</div>

						<button
							type="button"
							onClick={handleExport}
							disabled={isExporting}
							className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 disabled:opacity-50"
						>
							{isExporting ? (
								<>
									<Loader2 className="h-4 w-4 animate-spin" />
									Exporting...
								</>
							) : (
								<>
									<Download className="h-4 w-4" />
									Download CSV
								</>
							)}
						</button>
					</div>
				</div>

				<div className="mt-4 p-4 bg-muted/20 rounded-lg text-sm">
					<h3 className="font-medium mb-2">Export includes:</h3>
					<ul className="list-disc list-inside text-muted-foreground space-y-1">
						<li>Week start date</li>
						<li>User email and name</li>
						<li>Project name and code</li>
						<li>Days allocated</li>
						<li>Entry type (work/holiday/sick)</li>
					</ul>
				</div>
			</div>
		</div>
	);
}
