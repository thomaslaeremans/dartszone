import {
    Home,
    Target,
    Trophy,
    BarChart3,
    User,
    Settings,
    LogOut,
    Handshake,
    Users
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
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import logo from "@/assets/Logo.png";
import logoWhite from "@/assets/Logo-white.png";
import icon from "@/assets/icon.png";
import { useAuth } from "@/context/AuthContext";
import { useNavigate } from "react-router-dom";

const menuHomeItems = [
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
];

const menuOnlineItems = [
    {
        title: "Online spelen",
        url: "/Online-games",
        icon: Handshake,
    },
    {
        title: "Vrienden",
        url: "/friends",
        icon: Users,
    },
];

const menuProfileItems = [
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
        <Sidebar collapsible="icon">
            <SidebarHeader className="px-3 h-16 flex items-left justify-center">
                <div className="flex items-center gap-2">
                      {/* Light mode logo */}
                    <img
                        className="w-32 group-data-[collapsible=icon]:hidden dark:hidden"
                        src={logo}
                        alt="DartsZone Logo"
                    />
                    {/* Dark mode logo */}
                    <img
                        className="w-32 group-data-[collapsible=icon]:hidden hidden dark:block"
                        src={logoWhite} 
                        alt="DartsZone Logo"
                    />
                     <img
                        className="hidden w-32 group-data-[collapsible=icon]:block dark:hidden"
                        src={icon}
                        alt="DartsZone icon"
                    />
                </div>
            </SidebarHeader>

            <SidebarContent>
                <SidebarGroup>
                    <SidebarGroupLabel>Home</SidebarGroupLabel>
                    <SidebarGroupContent>
                        <SidebarMenu className="group-data-[collapsible=icon]:items-center">
                            {menuHomeItems.map((item) => (
                                <SidebarMenuItem key={item.title}>
                                    <SidebarMenuButton tooltip={item.title} onClick={() => navigate(item.url)}>
                                        <item.icon />
                                        <span>{item.title}</span>
                                    </SidebarMenuButton>
                                </SidebarMenuItem>
                            ))}
                        </SidebarMenu>
                    </SidebarGroupContent>
                </SidebarGroup>

                <SidebarGroup>
                    <SidebarGroupLabel>Online</SidebarGroupLabel>
                    <SidebarGroupContent>
                        <SidebarMenu className="group-data-[collapsible=icon]:items-center">
                            {menuOnlineItems.map((item) => (
                                <SidebarMenuItem key={item.title}>
                                    <SidebarMenuButton tooltip={item.title} onClick={() => navigate(item.url)}>
                                        <item.icon />
                                        <span>{item.title}</span>
                                    </SidebarMenuButton>
                                </SidebarMenuItem>
                            ))}
                        </SidebarMenu>
                    </SidebarGroupContent>
                </SidebarGroup>

                <SidebarGroup>
                    <SidebarGroupLabel>My DartsZone</SidebarGroupLabel>
                    <SidebarGroupContent>
                        <SidebarMenu className="group-data-[collapsible=icon]:items-center">
                            {menuProfileItems.map((item) => (
                                <SidebarMenuItem key={item.title}>
                                    <SidebarMenuButton tooltip={item.title} onClick={() => navigate(item.url)}>
                                        <item.icon />
                                        <span>{item.title}</span>
                                    </SidebarMenuButton>
                                </SidebarMenuItem>
                            ))}
                        </SidebarMenu>
                    </SidebarGroupContent>
                </SidebarGroup>
            </SidebarContent>

            <SidebarFooter className="mb-4">
                <SidebarMenu className="group-data-[collapsible=icon]:items-center gap-2">
                    <SidebarMenuItem>
                        <SidebarMenuButton tooltip={user?.name ?? ""} className="h-auto py-1.5 group-data-[collapsible=icon]:!pl-1 items-start">
                            <Avatar className="shrink-0 w-6 h-6">
                                <AvatarImage
                                    src={`${import.meta.env.VITE_API_URL}/storage/${user?.avatar}`}
                                    alt="User Avatar"
                                />
                                <AvatarFallback>
                                    {user?.name?.charAt(0).toUpperCase()}
                                </AvatarFallback>
                            </Avatar>
                            <div className="flex flex-col w-full gap-2 min-w-0">
                                <p className="font-medium truncate">{user?.name}</p>
                                <Badge variant="outline" className="w-fit"># {user?.discriminator}</Badge>
                            </div>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                    <SidebarMenuItem>
                        <SidebarMenuButton onClick={handleLogout} tooltip="Uitloggen">
                            <LogOut />
                            <span>Uitloggen</span>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarFooter>
        </Sidebar>
    );
}