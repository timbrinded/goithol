import { Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface DayInputProps {
	value: number;
	onChange: (value: number) => void;
	min?: number;
	max?: number;
	disabled?: boolean;
}

const QUICK_VALUES = [0.5, 1, 1.5, 2, 2.5, 3];

export function DayInput({
	value,
	onChange,
	min = 0.5,
	max = 5,
	disabled,
}: DayInputProps) {
	const increment = () => {
		const newValue = Math.min(value + 0.5, max);
		onChange(newValue);
	};

	const decrement = () => {
		const newValue = Math.max(value - 0.5, min);
		onChange(newValue);
	};

	const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
		const parsed = Number.parseFloat(e.target.value);
		if (!Number.isNaN(parsed)) {
			// Round to nearest 0.5
			const rounded = Math.round(parsed * 2) / 2;
			const clamped = Math.max(min, Math.min(max, rounded));
			onChange(clamped);
		}
	};

	const handleQuickValue = (quickValue: number) => {
		onChange(quickValue);
	};

	return (
		<div className="flex flex-col gap-2">
			<div className="flex items-center gap-2">
				<Button
					type="button"
					variant="outline"
					size="icon"
					onClick={decrement}
					disabled={disabled || value <= min}
					className="h-8 w-8"
				>
					<Minus className="h-3 w-3" />
				</Button>

				<Input
					type="number"
					value={value}
					onChange={handleInputChange}
					min={min}
					max={max}
					step={0.5}
					disabled={disabled}
					className="w-20 text-center"
				/>

				<Button
					type="button"
					variant="outline"
					size="icon"
					onClick={increment}
					disabled={disabled || value >= max}
					className="h-8 w-8"
				>
					<Plus className="h-3 w-3" />
				</Button>

				<span className="text-sm text-muted-foreground ml-1">days</span>
			</div>

			<div className="flex gap-1 flex-wrap">
				{QUICK_VALUES.map((quickValue) => (
					<Button
						key={quickValue}
						type="button"
						variant={value === quickValue ? "default" : "outline"}
						size="sm"
						onClick={() => handleQuickValue(quickValue)}
						disabled={disabled}
						className="h-7 px-2 text-xs"
					>
						{quickValue}
					</Button>
				))}
			</div>
		</div>
	);
}
