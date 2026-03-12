import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import { ModeToggle } from "@/components/mode-toggle";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { Toaster } from "@/components/ui/toaster";
import { useChallenges } from "@/context/ChallengeContext";
import ChallengeNotifications from "@/components/Challenges/ChallengeNotifications";
import { Badge } from "@/components/ui/badge";
import { useBackendStatus } from "@/hooks/useBackendStatus";
import { LogOut, Maximize, Minimize } from "lucide-react";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";

export default function DashboardLayout() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { showNotification, setShowNotification } = useChallenges();
  const backendOnline = useBackendStatus();
  const [isFullscreen, setIsFullscreen] = useState(false);

  const hideFooter =
    pathname === "/dartboard" ||
    pathname === "/challenge" ||
    pathname.startsWith("/challenge/") ||
    (pathname.startsWith("/tournaments/") && pathname.endsWith("/knockout"));

  const isInGame = pathname === "/dartboard";

  // Sync state met browser fullscreen events (bv. Escape key)
  useEffect(() => {
    const onChange = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  };

  return (
    <SidebarProvider
      style={{ "--sidebar-width-icon": "4rem" } as React.CSSProperties}
      defaultOpen={!isInGame}
    >
      <div className="flex w-full overflow-hidden" style={{ height: '100dvh' }}>
        {!isInGame && <AppSidebar />}

        <div className="flex flex-col flex-1 min-w-0 overflow-hidden bg-background">

          {/* HEADER */}
          <header className="shrink-0 px-4 h-16 flex items-center justify-between border-b border-sidebar bg-background/80 backdrop-blur">
            <div className="flex items-center gap-4">
              {!isInGame && <SidebarTrigger />}
              {backendOnline ? (
                <Badge className="bg-green-100 border border-green-700 text-green-700 dark:bg-green-950 dark:border-green-500 dark:text-green-500">Online</Badge>
              ) : (
                <Badge variant="destructive" className="bg-red-100 border border-red-600 text-red-600 dark:bg-red-950">DartsZone Offline</Badge>
              )}
               {isInGame && (
                <button
                  onClick={() => {
                    if (window.confirm("Ben je zeker dat je de game wil verlaten?")) {
                      localStorage.removeItem("quickgame_state");
                      navigate("/quick-game");
                    }
                  }}
                  className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-sm font-semibold transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                  Exit Game
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="icon"
                onClick={toggleFullscreen}
                title={isFullscreen ? "Volledig scherm verlaten" : "Volledig scherm"}
              >
                {isFullscreen ? <Minimize className="h-[1.2rem] w-[1.2rem]" /> : <Maximize className="h-[1.2rem] w-[1.2rem]" />}
              </Button>
              <ModeToggle />
            </div>
          </header>

          {/* PAGE CONTENT */}
          <div className="flex-1 overflow-y-auto overflow-x-hidden min-h-0">
            <Outlet />
          </div>

          {!hideFooter && (
            <footer className="px-4 flex justify-between py-6 text-sm text-muted-foreground border-t border-sidebar">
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