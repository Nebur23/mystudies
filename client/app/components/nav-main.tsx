import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "~/components/ui/sidebar"
import { Link } from "react-router"

export function NavMain({
  items,
  path,
}: {
  items: {
    title: string
    url: string
    icon?: React.ReactNode
  }[]
  path: string
}) {
  return (
    <nav aria-label="Student navigation">
      <SidebarGroup>
        <SidebarGroupLabel>Learning</SidebarGroupLabel>
        <SidebarGroupContent>
          <SidebarMenu>
            {items.map((item) => {
              const isActive =
                path === `/${item.url}` || path.startsWith(`/${item.url}/`);

              return (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton asChild isActive={isActive} tooltip={item.title}>
                    <Link to={item.url} aria-current={isActive ? "page" : undefined}>
                      {item.icon}
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              );
            })}
          </SidebarMenu>
        </SidebarGroupContent>
      </SidebarGroup>
    </nav>
  )
}
