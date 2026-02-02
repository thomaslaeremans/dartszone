import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import { ModeToggle } from "@/components/mode-toggle";
import { Outlet } from "react-router-dom";
import { Toaster } from "@/components/ui/toaster";

export default function DashboardLayout() {
  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full">
        <AppSidebar />
        <main className="flex-1">
          <header className="sticky top-0 z-10 border-b bg-background px-4 h-16 flex items-center justify-between">
            <SidebarTrigger />
            <ModeToggle />
          </header>
          <div className="">
            <Outlet />
          </div>
        </main>
      </div>
    </SidebarProvider>
  );
}