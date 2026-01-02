import { AlertCircle, CheckCircle } from "lucide-react";

interface TotalIndicatorProps {
	total: number;
	target?: number;
}

export function TotalIndicator({ total, target = 5 }: TotalIndicatorProps) {
	const isValid = Math.abs(total - target) < 0.001;
	const isOver = total > target;
	const remaining = target - total;

	return (
		<div
			className={`flex items-center gap-2 p-3 rounded-lg border ${
				isValid
					? "bg-green-50 border-green-200 text-green-700"
					: isOver
						? "bg-red-50 border-red-200 text-red-700"
						: "bg-yellow-50 border-yellow-200 text-yellow-700"
			}`}
		>
			{isValid ? (
				<CheckCircle className="h-5 w-5" />
			) : (
				<AlertCircle className="h-5 w-5" />
			)}

			<div className="flex-1">
				<span className="font-semibold">
					{total} / {target} days
				</span>
				{isValid ? (
					<span className="ml-2 text-sm">Ready to submit</span>
				) : isOver ? (
					<span className="ml-2 text-sm">
						Over by {(total - target).toFixed(1)} days
					</span>
				) : (
					<span className="ml-2 text-sm">
						{remaining.toFixed(1)} more day{remaining !== 1 ? "s" : ""} needed
					</span>
				)}
			</div>
		</div>
	);
}
