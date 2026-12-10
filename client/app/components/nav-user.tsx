import { useState } from "react"
import { Link, useNavigate } from "react-router"
import { toast } from "sonner"
import { signOut } from "~/lib/auth-client"
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "~/components/ui/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "~/components/ui/dropdown-menu"
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "~/components/ui/sidebar"
import { HugeiconsIcon } from "@hugeicons/react"
import { MoreVerticalCircle01Icon, UserCircle02Icon, Settings05Icon, Logout01Icon } from "@hugeicons/core-free-icons"

export function NavUser({
  user,
}: {
  user: {
    name: string
    email: string
    avatar: string
  }
}) {
  const initials = user.name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0] ?? "")
    .join("")
    .toUpperCase();
  const { isMobile } = useSidebar()
  const navigate = useNavigate()
  const [isSigningOut, setIsSigningOut] = useState(false)

  const handleSignOut = async () => {
    setIsSigningOut(true)
    try {
      const result = await signOut()
      if (result.error) {
        toast.error(result.error.message || "Unable to sign out. Please try again.")
        return
      }
      navigate("/sign-in")
    } catch {
      toast.error("Unable to sign out. Please try again.")
    } finally {
      setIsSigningOut(false)
    }
  }

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton
              size="lg"
              className="karatu-sidebar-user-button data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
            >
              <Avatar className="bg-pink-500 karatu-sidebar-user-avatar size-10 rounded-[100px]">
                <AvatarImage src={user.avatar} alt={user.name} />
                <AvatarFallback className="karatu-sidebar-user-fallback rounded-xl">{initials}</AvatarFallback>
              </Avatar>
              <div className="grid flex-1 text-left text-sm leading-tight">
                <span className="truncate font-medium">{user.name}</span>
                <span className="truncate text-xs text-muted-foreground">
                  {user.email}
                </span>
              </div>
              <HugeiconsIcon icon={MoreVerticalCircle01Icon} strokeWidth={2} className="ml-auto size-4" />
            </SidebarMenuButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            className="karatu-nav-user-menu w-(--radix-dropdown-menu-trigger-width) min-w-56 rounded-2xl"
            side={isMobile ? "bottom" : "right"}
            align="end"
            sideOffset={4}
          >
            <DropdownMenuLabel className="p-0 font-normal">
              <div className="karatu-nav-user-profile flex items-center gap-3 px-2 py-2 text-left text-sm">
                <Avatar className="karatu-sidebar-user-avatar size-10 rounded-xl">
                  <AvatarImage src={user.avatar} alt={user.name} />
                  <AvatarFallback className="karatu-sidebar-user-fallback rounded-xl">{initials}</AvatarFallback>
                </Avatar>
                <div className="grid flex-1 text-left text-sm leading-tight">
                  <span className="truncate font-medium">{user.name}</span>
                  <span className="truncate text-xs text-muted-foreground">
                    {user.email}
                  </span>
                </div>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuItem className="karatu-nav-user-item" asChild>
                <Link to="/profile/me">
                <HugeiconsIcon icon={UserCircle02Icon} strokeWidth={2} />
                Account
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem className="karatu-nav-user-item" asChild>
                <Link to="/profile/settings">
                  <HugeiconsIcon icon={Settings05Icon} strokeWidth={2} />
                  Settings
                </Link>
              </DropdownMenuItem>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem className="karatu-nav-user-item karatu-nav-user-signout" onSelect={handleSignOut} disabled={isSigningOut}>
              <HugeiconsIcon icon={Logout01Icon} strokeWidth={2} />
              {isSigningOut ? "Logging out..." : "Log out"}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  )
}
