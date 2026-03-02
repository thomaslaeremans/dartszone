import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import { ModeToggle } from "@/components/mode-toggle";
import { Outlet, useLocation } from "react-router-dom";
import { Toaster } from "@/components/ui/toaster";
import { useChallenges } from "@/context/ChallengeContext";
import ChallengeNotifications from "@/components/Challenges/ChallengeNotifications";

export default function DashboardLayout() {
  const { pathname } = useLocation();
  const isDartboard = pathname === "/dartboard";
  const { showNotification, setShowNotification } = useChallenges();

  return (
    <SidebarProvider style={{ "--sidebar-width-icon": "4rem" } as React.CSSProperties}>
  <div className="flex min-h-screen w-full">
    <AppSidebar />

    <div className="flex flex-col flex-1 sm:ring-4 ring-inset ring-sidebar sm:rounded-3xl bg-background sm:my-1 sm:mr-1">

      {/* HEADER */}
      <header className="sticky top-0 z-10 px-4 h-16 flex items-center justify-between border-b border-sidebar bg-background/80 backdrop-blur mt-3 mx-3">
        <div className="flex items-center gap-4">
          <SidebarTrigger />
        </div>
        <ModeToggle />
      </header>

      {/* PAGE CONTENT */}
      <div className="flex-1">
        <Outlet />
      </div>

      {/* FOOTER */}
      <footer className="px-4 flex justify-between py-6 text-sm text-muted-foreground border-t border-sidebar mt-4 mx-3">
        © {new Date().getFullYear()} — DartsZone. All rights reserved.
        <p>Created by Thomas Laeremans</p>
      </footer>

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