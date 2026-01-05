import { Link } from "@tanstack/react-router";
import { Clock, History, Home, Menu, X } from "lucide-react";
import { useState } from "react";
import ClerkHeader from "../integrations/clerk/header-user.tsx";
import { AdminNavLink } from "./AdminNavLink";

export default function Header() {
	const [isMobileOpen, setIsMobileOpen] = useState(false);

	return (
		<>
			{/* Mobile header - only visible on small screens */}
			<header className="md:hidden sticky top-0 z-40 px-6 py-4 flex items-center justify-between bg-white/70 backdrop-blur-md border-b border-white/20 shadow-[0_4px_30px_rgba(0,0,0,0.03)] transition-all duration-300">
				<div className="flex items-center gap-4">
					<button
						type="button"
						onClick={() => setIsMobileOpen(true)}
						className="p-2 text-deep-ocean hover:bg-driftwood/30 rounded-full transition-colors active:scale-95 duration-200"
						aria-label="Open menu"
					>
						<Menu size={24} strokeWidth={1.5} />
					</button>
					<h1 className="text-2xl font-display font-bold text-deep-ocean tracking-tight">
						<Link to="/">MSL Timesheets</Link>
					</h1>
				</div>
				<ClerkHeader />
			</header>

			{/* Mobile backdrop */}
			{isMobileOpen && (
				<button
					type="button"
					className="md:hidden fixed inset-0 bg-deep-ocean/20 backdrop-blur-sm z-50 transition-opacity duration-300 cursor-default"
					onClick={() => setIsMobileOpen(false)}
					aria-label="Close menu"
				/>
			)}

			{/* Sidebar - always visible on desktop, toggleable on mobile */}
			<aside
				className={`fixed top-0 left-0 h-full w-80 bg-sand text-deep-ocean shadow-2xl z-50 transform transition-transform duration-500 ease-out flex flex-col border-r border-white/50 md:translate-x-0 ${
					isMobileOpen ? "translate-x-0" : "-translate-x-full"
				}`}
			>
				<div className="flex items-center justify-between p-6 border-b border-driftwood/50">
					<h2 className="text-2xl font-display font-bold text-deep-ocean">MSL Timesheets</h2>
					<button
						type="button"
						onClick={() => setIsMobileOpen(false)}
						className="md:hidden p-2 text-slate-500 hover:bg-driftwood/30 rounded-full transition-colors active:scale-95 duration-200"
						aria-label="Close menu"
					>
						<X size={24} strokeWidth={1.5} />
					</button>
				</div>

				<nav className="flex-1 p-6 overflow-y-auto space-y-2">
					<Link
						to="/"
						onClick={() => setIsMobileOpen(false)}
						className="flex items-center gap-4 p-4 rounded-2xl hover:bg-white/80 transition-all duration-300 group"
						activeProps={{
							className:
								"flex items-center gap-4 p-4 rounded-2xl bg-white shadow-sm text-sea-glass transition-all duration-300",
						}}
					>
						<Home size={22} strokeWidth={1.5} className="group-hover:text-sea-glass transition-colors" />
						<span className="font-display font-medium text-lg">Home</span>
					</Link>

					{/* Timesheet Links */}
					<div className="my-6 px-4">
						<span className="text-xs font-bold text-wet-sand uppercase tracking-widest">
							Timesheets
						</span>
					</div>

					<Link
						to="/timesheet"
						onClick={() => setIsMobileOpen(false)}
						className="flex items-center gap-4 p-4 rounded-2xl hover:bg-white/80 transition-all duration-300 group"
						activeProps={{
							className:
								"flex items-center gap-4 p-4 rounded-2xl bg-white shadow-sm text-sea-glass transition-all duration-300",
						}}
					>
						<Clock size={22} strokeWidth={1.5} className="group-hover:text-sea-glass transition-colors" />
						<span className="font-display font-medium text-lg">Submit Timesheet</span>
					</Link>

					<Link
						to="/history"
						onClick={() => setIsMobileOpen(false)}
						className="flex items-center gap-4 p-4 rounded-2xl hover:bg-white/80 transition-all duration-300 group"
						activeProps={{
							className:
								"flex items-center gap-4 p-4 rounded-2xl bg-white shadow-sm text-sea-glass transition-all duration-300",
						}}
					>
						<History size={22} strokeWidth={1.5} className="group-hover:text-sea-glass transition-colors" />
						<span className="font-display font-medium text-lg">My History</span>
					</Link>

					<div className="border-t border-driftwood/50 my-4" />

					<AdminNavLink onNavigate={() => setIsMobileOpen(false)} />
				</nav>

				{/* User section at bottom of sidebar */}
				<div className="p-4 border-t border-driftwood/50">
					<ClerkHeader />
				</div>
			</aside>
		</>
	);
}
