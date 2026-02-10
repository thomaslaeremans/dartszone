import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import { ModeToggle } from "@/components/mode-toggle";
import { Outlet, useLocation } from "react-router-dom";
import { Toaster } from "@/components/ui/toaster";


export default function DashboardLayout() {
  const { pathname } = useLocation();
  const isDartboard = pathname === "/dartboard";

  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full">
        <AppSidebar />

        <main className="flex-1">
          <header className="sticky top-0 z-10 border-b bg-background px-4 h-16 flex items-center justify-between">

            <div className="flex items-center gap-4">
              <SidebarTrigger />
            </div>

            <ModeToggle />
          </header>

          <div>
            <Outlet />
          </div>
        </main>
      </div>
    </SidebarProvider>
  );
}