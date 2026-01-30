import {
    Home,
    Target,
    Trophy,
    BarChart3,
    User,
    Settings,
    LogOut,
} from "lucide-react";

import {
    Sidebar,
    SidebarContent,
    SidebarGroup,
    SidebarGroupContent,
    SidebarGroupLabel,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    SidebarHeader,
    SidebarFooter,
} from "@/components/ui/sidebar";

import logo from "@/assets/logo.png";
import { useAuth } from "@/context/AuthContext";
import { useNavigate, Link } from "react-router-dom";

const menuItems = [
    {
        title: "Dashboard",
        url: "/dashboard",
        icon: Home,
    },
    {
        title: "Quick Game",
        url: "/quick-game",
        icon: Target,
    },
    {
        title: "Toernooien",
        url: "/tournaments",
        icon: Trophy,
    },
    {
        title: "Statistieken",
        url: "/statistics",
        icon: BarChart3,
    },
    {
        title: "Profiel",
        url: "/profile",
        icon: User,
    },
    {
        title: "Instellingen",
        url: "/settings",
        icon: Settings,
    },
];

export function AppSidebar() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    const handleLogout = async () => {
        await logout();
        navigate("/login");
    };

    return (
        <Sidebar>
            <SidebarHeader className="border-b px-6 h-16 flex items-left">
                <div className="flex items-center gap-2">
                    <img className="w-32" src={logo} alt="DartsZone Logo" />
                </div>
            </SidebarHeader>

            <SidebarContent>
                <SidebarGroup>
                    <SidebarGroupLabel>Menu</SidebarGroupLabel>
                    <SidebarGroupContent>
                        <SidebarMenu>
                            {menuItems.map((item) => (
                                <SidebarMenuItem key={item.title}>
                                    <SidebarMenuButton asChild>
                                        <Link to={item.url}>
                                            <item.icon />
                                            <span>{item.title}</span>
                                        </Link>
                                    </SidebarMenuButton>
                                </SidebarMenuItem>
                            ))}
                        </SidebarMenu>
                    </SidebarGroupContent>
                </SidebarGroup>
            </SidebarContent>

            <SidebarFooter className="border-t p-4">
                <SidebarMenu>
                    <SidebarMenuItem>
                        <div className="px-2 py-1.5 text-sm">
                            <p className="font-medium">{user?.name}</p>
                            <p className="text-xs text-muted-foreground">{user?.email}</p>
                        </div>
                    </SidebarMenuItem>
                    <SidebarMenuItem>
                        <SidebarMenuButton onClick={handleLogout}>
                            <LogOut />
                            <span>Uitloggen</span>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarFooter>
        </Sidebar>
    );
}