import { SignInButton, useUser } from "@clerk/clerk-react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { CalendarCheck, Clock, Loader2, Users } from "lucide-react";
import { useEffect } from "react";

const IS_DEV = import.meta.env.DEV;
const DEV_AUTH_BYPASS = import.meta.env.VITE_DEV_AUTH_BYPASS === "true";

export const Route = createFileRoute("/")({ component: LandingPage });

// Separate component for dev mode - no Clerk hooks
function DevModeLanding() {
	const navigate = useNavigate();

	useEffect(() => {
		navigate({ to: "/timesheet" });
	}, [navigate]);

	return (
		<div className="min-h-screen flex items-center justify-center">
			<Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
		</div>
	);
}

// Production component - uses Clerk
function ProductionLanding() {
	const { isLoaded, isSignedIn } = useUser();
	const navigate = useNavigate();

	// Redirect authenticated users to timesheet form
	useEffect(() => {
		if (isLoaded && isSignedIn) {
			navigate({ to: "/timesheet" });
		}
	}, [isLoaded, isSignedIn, navigate]);

	if (!isLoaded) {
		return (
			<div className="min-h-screen flex items-center justify-center">
				<Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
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
						GO IT Hol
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
