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
		<div className="min-h-screen bg-gradient-to-b from-background to-muted/20">
			<div className="max-w-4xl mx-auto px-6 py-20">
				<div className="text-center mb-16">
					<div className="inline-flex items-center justify-center h-20 w-20 rounded-2xl bg-primary/10 mb-6">
						<CalendarCheck className="h-10 w-10 text-primary" />
					</div>
					<h1 className="text-4xl md:text-5xl font-bold mb-4">Goithol</h1>
					<p className="text-xl text-muted-foreground max-w-2xl mx-auto">
						Simple and efficient timesheet management for your team. Submit
						weekly hours, track projects, and keep operations running smoothly.
					</p>
				</div>

				<div className="grid md:grid-cols-3 gap-6 mb-16">
					<div className="bg-card border rounded-xl p-6 text-center">
						<div className="inline-flex items-center justify-center h-12 w-12 rounded-lg bg-blue-100 text-blue-600 mb-4">
							<Clock className="h-6 w-6" />
						</div>
						<h3 className="font-semibold mb-2">Quick Submission</h3>
						<p className="text-sm text-muted-foreground">
							Submit your weekly timesheet in under a minute with smart defaults
							and sticky preferences.
						</p>
					</div>
					<div className="bg-card border rounded-xl p-6 text-center">
						<div className="inline-flex items-center justify-center h-12 w-12 rounded-lg bg-green-100 text-green-600 mb-4">
							<CalendarCheck className="h-6 w-6" />
						</div>
						<h3 className="font-semibold mb-2">Never Miss a Week</h3>
						<p className="text-sm text-muted-foreground">
							Get notified about missing submissions and easily catch up on past
							weeks.
						</p>
					</div>
					<div className="bg-card border rounded-xl p-6 text-center">
						<div className="inline-flex items-center justify-center h-12 w-12 rounded-lg bg-purple-100 text-purple-600 mb-4">
							<Users className="h-6 w-6" />
						</div>
						<h3 className="font-semibold mb-2">Team Overview</h3>
						<p className="text-sm text-muted-foreground">
							Admins can track submissions, view project allocations, and export
							reports.
						</p>
					</div>
				</div>

				<div className="text-center">
					<SignInButton mode="modal">
						<button
							type="button"
							className="inline-flex items-center gap-2 px-8 py-4 bg-primary text-primary-foreground font-semibold rounded-lg hover:bg-primary/90 transition-colors text-lg"
						>
							Sign In to Get Started
						</button>
					</SignInButton>
					<p className="mt-4 text-sm text-muted-foreground">
						Sign in with your company account to access timesheets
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
