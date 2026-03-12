import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import { ModeToggle } from "@/components/mode-toggle";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { Toaster } from "@/components/ui/toaster";
import { useChallenges } from "@/context/ChallengeContext";
import ChallengeNotifications from "@/components/Challenges/ChallengeNotifications";
import { Badge } from "@/components/ui/badge";
import { useBackendStatus } from "@/hooks/useBackendStatus";
import { LogOut } from "lucide-react";

export default function DashboardLayout() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { showNotification, setShowNotification } = useChallenges();
  const backendOnline = useBackendStatus();

  const hideFooter =
    pathname === "/dartboard" ||
    pathname === "/challenge" ||
    pathname.startsWith("/challenge/") ||
    (pathname.startsWith("/tournaments/") && pathname.endsWith("/knockout"));

  const isInGame = pathname === "/dartboard";

  return (
    <SidebarProvider
      style={{ "--sidebar-width-icon": "4rem" } as React.CSSProperties}
      defaultOpen={!isInGame}
    >
      <div className="flex min-h-screen w-full overflow-x-hidden">
        {/* Sidebar verbergen tijdens game */}
        {!isInGame && <AppSidebar />}

        <div className="flex flex-col flex-1 min-w-0 overflow-x-hidden bg-background">

          {/* HEADER */}
          <header className="sticky top-0 z-10 px-4 h-16 flex items-center justify-between border-b border-sidebar bg-background/80 backdrop-blur mt-3 mx-3">
            <div className="flex items-center gap-4">
              {!isInGame && <SidebarTrigger />}
              {backendOnline ? (
                <Badge className="bg-green-100 border border-green-700 text-green-700 dark:bg-green-950 dark:border-green-500 dark:text-green-500">Online</Badge>
              ) : (
                <Badge variant="destructive" className="bg-red-100 border border-red-600 text-red-600 dark:bg-red-950">DartsZone Offline</Badge>
              )}
            </div>

            <div className="flex items-center gap-3">
              {isInGame && (
                <button
                  onClick={() => {
                    if (window.confirm("Ben je zeker dat je de game wil verlaten?")) {
                      navigate("/quick-game");
                    }
                  }}
                  className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-sm font-semibold transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                  Exit Game
                </button>
              )}
              <ModeToggle />
            </div>
          </header>

          {/* PAGE CONTENT */}
          <div className="flex-1">
            <Outlet />
          </div>

          {!hideFooter && (
            <footer className="px-4 flex justify-between py-6 text-sm text-muted-foreground border-t border-sidebar mt-4 mx-3">
              © {new Date().getFullYear()} — DartsZone. All rights reserved.
              <p className="text-right">Created by Thomas Laeremans</p>
            </footer>
          )}

        </div>
      </div>

      <Toaster />

      <ChallengeNotifications
        open={showNotification}
        onClose={() => setShowNotification(false)}
      />
    </SidebarProvider>
  );
}