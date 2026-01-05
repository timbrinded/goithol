import {
	type ColumnDef,
	type SortingState,
	flexRender,
	getCoreRowModel,
	getSortedRowModel,
	useReactTable,
} from "@tanstack/react-table";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

interface DataTableProps<TData> {
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	columns: ColumnDef<TData, any>[];
	data: TData[];
	footer?: React.ReactNode;
	emptyMessage?: string;
	className?: string;
}

export function DataTable<TData>({
	columns,
	data,
	footer,
	emptyMessage = "No data found.",
	className,
}: DataTableProps<TData>) {
	const [sorting, setSorting] = useState<SortingState>([]);

	const table = useReactTable({
		data,
		columns,
		getCoreRowModel: getCoreRowModel(),
		getSortedRowModel: getSortedRowModel(),
		onSortingChange: setSorting,
		state: { sorting },
	});

	return (
		<div className={cn("border rounded-lg overflow-hidden", className)}>
			<table className="w-full">
				<thead className="bg-muted/50">
					{table.getHeaderGroups().map((headerGroup) => (
						<tr key={headerGroup.id}>
							{headerGroup.headers.map((header) => {
								const canSort = header.column.getCanSort();
								const sorted = header.column.getIsSorted();

								return (
									<th
										key={header.id}
										className={cn(
											"p-3 text-left font-semibold",
											canSort && "cursor-pointer select-none hover:bg-muted/70",
											header.column.columnDef.meta?.headerClassName,
										)}
										onClick={header.column.getToggleSortingHandler()}
									>
										<div className="flex items-center gap-1">
											{header.isPlaceholder
												? null
												: flexRender(
														header.column.columnDef.header,
														header.getContext(),
													)}
											{canSort && (
												<span className="ml-1">
													{sorted === "asc" ? (
														<ArrowUp className="h-4 w-4" />
													) : sorted === "desc" ? (
														<ArrowDown className="h-4 w-4" />
													) : (
														<ArrowUpDown className="h-4 w-4 text-muted-foreground" />
													)}
												</span>
											)}
										</div>
									</th>
								);
							})}
						</tr>
					))}
				</thead>
				<tbody>
					{table.getRowModel().rows.length === 0 ? (
						<tr>
							<td
								colSpan={columns.length}
								className="p-8 text-center text-muted-foreground"
							>
								{emptyMessage}
							</td>
						</tr>
					) : (
						table.getRowModel().rows.map((row) => (
							<tr key={row.id} className="border-b hover:bg-muted/50">
								{row.getVisibleCells().map((cell) => (
									<td
										key={cell.id}
										className={cn(
											"p-3",
											cell.column.columnDef.meta?.cellClassName,
										)}
									>
										{flexRender(cell.column.columnDef.cell, cell.getContext())}
									</td>
								))}
							</tr>
						))
					)}
				</tbody>
				{footer && (
					<tfoot className="bg-muted/30 font-semibold">{footer}</tfoot>
				)}
			</table>
		</div>
	);
}

// Type augmentation for column meta
declare module "@tanstack/react-table" {
	// biome-ignore lint/correctness/noUnusedVariables: TanStack Table requires these generics
	interface ColumnMeta<TData, TValue> {
		headerClassName?: string;
		cellClassName?: string;
	}
}
