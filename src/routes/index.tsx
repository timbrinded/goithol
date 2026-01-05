import { SignInButton, useUser } from "@clerk/clerk-react";
import { useQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import {
	AlertCircle,
	ArrowRight,
	BarChart3,
	CalendarCheck,
	CheckCircle2,
	Clock,
	Loader2,
	Users,
} from "lucide-react";
import { getDashboardStats } from "../server/admin";
import {
	getCurrentWeekStart,
	getUserTimesheets,
	hasTimesheetForWeek,
} from "../server/timesheets";

const IS_DEV = import.meta.env.DEV;
const DEV_AUTH_BYPASS = import.meta.env.VITE_DEV_AUTH_BYPASS === "true";

export const Route = createFileRoute("/")({ component: LandingPage });

function UserDashboard({ userId }: { userId: string }) {
	// 1. Get Current Week Status
	const { data: currentWeekStart } = useQuery({
		queryKey: ["currentWeekStart"],
		queryFn: () => getCurrentWeekStart(),
	});

	const { data: hasSubmission } = useQuery({
		queryKey: ["hasTimesheet", currentWeekStart],
		queryFn: () =>
			currentWeekStart
				? hasTimesheetForWeek({ data: { weekStart: currentWeekStart } })
				: Promise.resolve(false),
		enabled: !!currentWeekStart,
	});

	// 2. Get Recent History
	const { data: recentTimesheets } = useQuery({
		queryKey: ["recentTimesheets", userId],
		queryFn: () => getUserTimesheets(),
	});

	if (!currentWeekStart) return null;

	return (
		<div className="space-y-8 animate-in fade-in duration-500">
			<section className="space-y-4">
				<h2 className="text-3xl font-display font-bold text-deep-ocean">
					This Week
				</h2>
				<div className="bg-linen rounded-stone shadow-ambient p-8 border border-driftwood/30">
					<div className="flex flex-col md:flex-row items-center justify-between gap-6">
						<div className="space-y-2 text-center md:text-left">
							<div className="flex items-center justify-center md:justify-start gap-3">
								<CalendarCheck className="text-sea-glass h-6 w-6" strokeWidth={1.5} />
								<h3 className="text-xl font-bold text-deep-ocean">
									Week of {new Date(currentWeekStart).toLocaleDateString(undefined, { month: 'long', day: 'numeric' })}
								</h3>
							</div>
							<p className="text-slate-500 max-w-md">
								{hasSubmission
									? "You're all caught up! Enjoy the rest of your week."
									: "Keep your records up to date by logging your hours for this week."}
							</p>
						</div>

						{hasSubmission ? (
							<div className="flex items-center gap-3 bg-margarita/20 text-olive-700 px-6 py-3 rounded-full font-medium">
								<CheckCircle2 className="h-5 w-5" />
								<span>Submitted</span>
							</div>
						) : (
							<Link
								to="/timesheet"
								search={{ weekStart: currentWeekStart }}
								className="inline-flex items-center gap-2 bg-sea-glass text-white px-8 py-3 rounded-full hover:bg-lagoon transition-all active:scale-95 shadow-md font-medium"
							>
								<span>Log Hours</span>
								<ArrowRight className="h-4 w-4" />
							</Link>
						)}
					</div>
				</div>
			</section>

			<section className="space-y-4">
				<div className="flex items-center justify-between">
					<h2 className="text-2xl font-display font-bold text-deep-ocean">
						Recent Logs
					</h2>
					<Link
						to="/history"
						className="text-sea-glass hover:text-lagoon text-sm font-medium hover:underline underline-offset-4"
					>
						View All
					</Link>
				</div>
				
				<div className="grid md:grid-cols-3 gap-6">
					{Array.isArray(recentTimesheets) && recentTimesheets.slice(0, 3).map((ts) => (
						<div
							key={ts.id}
							className="bg-white p-6 rounded-[1.5rem] shadow-[0_4px_20px_-4px_rgba(0,0,0,0.05)] border border-driftwood/20 flex flex-col justify-between hover:shadow-md transition-shadow"
						>
							<div className="mb-4">
								<div className="text-sm text-wet-sand uppercase tracking-wider font-bold mb-1">
									Week of
								</div>
								<div className="text-xl font-display font-bold text-deep-ocean">
									{new Date(ts.weekStart).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
								</div>
							</div>
							<div className="flex items-center justify-between pt-4 border-t border-driftwood/30">
								<span className="text-slate-600 text-sm">
									{ts.entries.length} {ts.entries.length === 1 ? 'Project' : 'Projects'}
								</span>
								<div className="h-8 w-8 rounded-full bg-margarita/30 flex items-center justify-center text-olive-700">
									<CheckCircle2 className="h-4 w-4" />
								</div>
							</div>
						</div>
					))}
					
					{(!Array.isArray(recentTimesheets) || recentTimesheets.length === 0) && (
						<div className="col-span-full py-12 text-center bg-white/50 rounded-2xl border border-dashed border-driftwood">
							<p className="text-slate-500">No timesheets submitted yet.</p>
						</div>
					)}
				</div>
			</section>
		</div>
	);
}

function AdminDashboard() {
	const { data: stats } = useQuery({
		queryKey: ["adminStats"],
		queryFn: () => getDashboardStats(),
	});

	if (!stats) return <div className="py-12 flex justify-center"><Loader2 className="animate-spin text-driftwood" /></div>;

	return (
		<div className="space-y-8 animate-in fade-in duration-500">
			<section>
				<h2 className="text-3xl font-display font-bold text-deep-ocean mb-6">
					Captain's Deck
				</h2>
				<div className="grid md:grid-cols-3 gap-6">
					{/* Card 1: Missing Sheets */}
					<div className="bg-linen p-6 rounded-stone shadow-ambient border border-driftwood/30 relative overflow-hidden group">
						<div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
							<AlertCircle className="h-24 w-24 text-berry" />
						</div>
						<div className="relative z-10">
							<p className="text-slate-500 font-medium mb-1">Missing This Week</p>
							<div className="text-4xl font-display font-bold text-deep-ocean mb-4">
								{stats.missingThisWeek}
							</div>
							<Link
								to="/admin/missing"
								className="text-berry font-medium hover:text-red-700 inline-flex items-center gap-1 text-sm"
							>
								Send Reminders <ArrowRight className="h-3 w-3" />
							</Link>
						</div>
					</div>

					{/* Card 2: Total Users */}
					<div className="bg-linen p-6 rounded-stone shadow-ambient border border-driftwood/30 relative overflow-hidden group">
						<div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
							<Users className="h-24 w-24 text-sea-glass" />
						</div>
						<div className="relative z-10">
							<p className="text-slate-500 font-medium mb-1">Active Team</p>
							<div className="text-4xl font-display font-bold text-deep-ocean mb-4">
								{stats.totalUsers}
							</div>
							<Link
								to="/admin/users"
								className="text-sea-glass font-medium hover:text-lagoon inline-flex items-center gap-1 text-sm"
							>
								Manage Roster <ArrowRight className="h-3 w-3" />
							</Link>
						</div>
					</div>

					{/* Card 3: Total Submissions */}
					<div className="bg-linen p-6 rounded-stone shadow-ambient border border-driftwood/30 relative overflow-hidden group">
						<div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
							<BarChart3 className="h-24 w-24 text-sunset" />
						</div>
						<div className="relative z-10">
							<p className="text-slate-500 font-medium mb-1">Total Logs</p>
							<div className="text-4xl font-display font-bold text-deep-ocean mb-4">
								{stats.totalTimesheets}
							</div>
							<Link
								to="/admin/timesheets"
								className="text-sunset font-medium hover:text-orange-700 inline-flex items-center gap-1 text-sm"
							>
								View Reports <ArrowRight className="h-3 w-3" />
							</Link>
						</div>
					</div>
				</div>
			</section>

			<section className="grid md:grid-cols-2 gap-8">
				<div className="space-y-4">
					<h3 className="text-xl font-display font-bold text-deep-ocean">Top Projects</h3>
					<div className="bg-white rounded-[1.5rem] shadow-sm border border-driftwood/30 overflow-hidden">
						{stats.topProjects.map((project, i) => (
							<div 
								key={project.name}
								className="p-4 border-b border-driftwood/20 last:border-0 flex items-center justify-between hover:bg-slate-50 transition-colors"
							>
								<div className="flex items-center gap-4">
									<div className="h-8 w-8 rounded-lg bg-sand flex items-center justify-center font-bold text-slate-500 text-sm">
										{i + 1}
									</div>
									<span className="font-medium text-deep-ocean">{project.name}</span>
								</div>
								<span className="text-slate-500 text-sm">{project.totalDays} days</span>
							</div>
						))}
					</div>
				</div>
				
				<div className="space-y-4">
					<h3 className="text-xl font-display font-bold text-deep-ocean">Quick Actions</h3>
					<div className="grid grid-cols-2 gap-4">
						<Link to="/admin/projects" className="bg-white p-6 rounded-2xl border border-driftwood/30 shadow-sm hover:shadow-md hover:-translate-y-1 transition-all text-center group">
							<div className="mx-auto h-10 w-10 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
								<BarChart3 className="h-5 w-5" />
							</div>
							<span className="font-medium text-slate-700">Project Stats</span>
						</Link>
						<Link to="/admin/export" className="bg-white p-6 rounded-2xl border border-driftwood/30 shadow-sm hover:shadow-md hover:-translate-y-1 transition-all text-center group">
							<div className="mx-auto h-10 w-10 bg-green-50 text-green-600 rounded-full flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
								<ArrowRight className="h-5 w-5" />
							</div>
							<span className="font-medium text-slate-700">Export CSV</span>
						</Link>
					</div>
				</div>
			</section>
		</div>
	);
}

// Dev mode dashboard - no Clerk hooks, uses mock user
function DevModeLanding() {
	const devUser = {
		id: "dev_user_admin",
		firstName: "Dev",
	};

	return (
		<div className="max-w-5xl mx-auto">
			<div className="mb-8">
				<h1 className="text-4xl font-display font-bold text-deep-ocean mb-2">
					Good Morning, {devUser.firstName}
				</h1>
				<p className="text-slate-500">
					{new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}
				</p>
			</div>

			<UserDashboard userId={devUser.id} />
		</div>
	);
}

// Production component - uses Clerk
function ProductionLanding() {
	const { isLoaded, isSignedIn, user } = useUser();

	if (!isLoaded) {
		return (
			<div className="min-h-[50vh] flex items-center justify-center">
				<Loader2 className="h-8 w-8 animate-spin text-wet-sand" />
			</div>
		);
	}

	if (isSignedIn && user) {
		return (
			<div className="max-w-5xl mx-auto">
				<div className="mb-8">
					<h1 className="text-4xl font-display font-bold text-deep-ocean mb-2">
						Good Morning, {user.firstName || "Traveler"}
					</h1>
					<p className="text-slate-500">
						{new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}
					</p>
				</div>
				
				<UserDashboard userId={user.id} />
			</div>
		);
	}

	// Show landing page for unauthenticated users
	return (
		<div className="min-h-[80vh] flex flex-col justify-center">
			<div className="max-w-4xl mx-auto px-6 py-12">
				<div className="text-center mb-16 space-y-6">
					<div className="inline-flex items-center justify-center h-24 w-24 rounded-full bg-white shadow-xl mb-4 border border-white/50">
						<CalendarCheck className="h-10 w-10 text-sea-glass" strokeWidth={1.5} />
					</div>
					<h1 className="text-5xl md:text-6xl font-display font-bold text-deep-ocean tracking-tight">
						MSL Timesheets
					</h1>
					<p className="text-xl md:text-2xl text-slate-500 font-light max-w-2xl mx-auto leading-relaxed">
						Simple, tranquil time tracking. Submit your hours, track projects, 
						and keep your day moving like a gentle breeze.
					</p>
				</div>

				<div className="grid md:grid-cols-3 gap-8 mb-20">
					<div className="bg-white rounded-[2rem] p-8 text-center shadow-[0_20px_40px_-15px_rgba(0,0,0,0.05)] border border-driftwood/30 hover:-translate-y-1 transition-transform duration-300">
						<div className="inline-flex items-center justify-center h-14 w-14 rounded-2xl bg-sand text-deep-ocean mb-6">
							<Clock className="h-7 w-7" strokeWidth={1.5} />
						</div>
						<h3 className="font-display font-bold text-xl mb-3 text-deep-ocean">Quick Submission</h3>
						<p className="text-slate-500 leading-relaxed">
							Submit your weekly log in moments with smart defaults that learn your rhythm.
						</p>
					</div>
					<div className="bg-white rounded-[2rem] p-8 text-center shadow-[0_20px_40px_-15px_rgba(0,0,0,0.05)] border border-driftwood/30 hover:-translate-y-1 transition-transform duration-300">
						<div className="inline-flex items-center justify-center h-14 w-14 rounded-2xl bg-sand text-sea-glass mb-6">
							<CalendarCheck className="h-7 w-7" strokeWidth={1.5} />
						</div>
						<h3 className="font-display font-bold text-xl mb-3 text-deep-ocean">Never Miss a Week</h3>
						<p className="text-slate-500 leading-relaxed">
							Gentle reminders help you catch up on past weeks without the stress.
						</p>
					</div>
					<div className="bg-white rounded-[2rem] p-8 text-center shadow-[0_20px_40px_-15px_rgba(0,0,0,0.05)] border border-driftwood/30 hover:-translate-y-1 transition-transform duration-300">
						<div className="inline-flex items-center justify-center h-14 w-14 rounded-2xl bg-sand text-sunset mb-6">
							<Users className="h-7 w-7" strokeWidth={1.5} />
						</div>
						<h3 className="font-display font-bold text-xl mb-3 text-deep-ocean">Team Overview</h3>
						<p className="text-slate-500 leading-relaxed">
							Admins get a clear view of allocations and reports, as calm as the ocean.
						</p>
					</div>
				</div>

				<div className="text-center">
					<SignInButton mode="modal">
						<button
							type="button"
							className="inline-flex items-center gap-3 px-10 py-5 bg-sea-glass text-white font-medium rounded-full hover:bg-lagoon transition-all duration-300 shadow-lg hover:shadow-xl text-lg active:scale-95"
						>
							<span>Sign In to Get Started</span>
						</button>
					</SignInButton>
					<p className="mt-6 text-sm text-wet-sand font-medium uppercase tracking-widest">
						Company Account Required
					</p>
				</div>
			</div>
		</div>
	);
}

function LandingPage() {
	// In dev bypass mode, use component without Clerk hooks
	if (IS_DEV && DEV_AUTH_BYPASS) {
		return <DevModeLanding />;
	}

	return <ProductionLanding />;
}