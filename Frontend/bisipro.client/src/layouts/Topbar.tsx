import { Bell, ChevronRight, LogOut, Moon, Sun } from "lucide-react"
import { Link, useLocation } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { useAuth } from "@/context/authContext"
import { useTheme } from "@/context/themeContext"
import { allNavigationItems, getNavigationByRole, normaliseRole } from "@/layouts/NavConfig"

export function Topbar() {
  const { pathname } = useLocation()
  const { user, logout } = useAuth()
  const { theme, toggleTheme } = useTheme()
  const themeLabel = theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
  // Roles can share a link under different titles (e.g. /kyc), so the user's own menu is checked first.
  const ownNavigationItems = getNavigationByRole(user?.role ?? "").flatMap((group) => group.items)
  const navigationItems = [...ownNavigationItems, ...allNavigationItems]
  // A page inside a section, such as /auctions/:groupId, shows the name of that section.
  const currentPage = (
    navigationItems.find((item) => item.href === pathname) ??
    navigationItems.find((item) => pathname.startsWith(`${item.href}/`))
  )?.title ?? "Dashboard"
  const initials = user?.fullName.split(" ").map((name) => name[0]).slice(0, 2).join("") || "BP"

  return (
    <header className="sticky top-0 z-20 flex h-[4.5rem] shrink-0 items-center gap-3 border-b border-border-soft bg-surface/95 px-4 backdrop-blur sm:px-6">
      <SidebarTrigger className="text-[#38584f] dark:text-ink-soft hover:bg-tint-soft md:hidden" />
      <div className="hidden items-center gap-2 text-sm sm:flex">
        <span className="text-ink-subtle">Home</span>
        <ChevronRight className="size-4 text-[#a0b0aa] dark:text-ink-faint" />
        <span className="font-bold text-ink">{currentPage}</span>
      </div>

      <div className="ml-auto flex items-center gap-1">
        <Button variant="ghost" size="icon" className="text-[#38584f] dark:text-ink-soft hover:bg-tint-soft" aria-label={themeLabel} title={themeLabel} onClick={toggleTheme}>{theme === "dark" ? <Sun /> : <Moon />}</Button>
        <Button variant="ghost" size="icon" className="relative text-[#38584f] dark:text-ink-soft hover:bg-tint-soft" aria-label="Notifications"><Bell /><span className="absolute top-1.5 right-1.5 size-2 rounded-full bg-[#d8534f] ring-2 ring-surface" /></Button>
        <div className="ml-1 flex items-center gap-1 border-l border-border-faint pl-2 sm:gap-2 sm:pl-3">
          <Link
            to="/profile"
            aria-label="View your profile"
            title="View your profile"
            className="flex items-center gap-2 rounded-full p-0.5 pr-1 transition-colors hover:bg-tint-soft focus-visible:ring-2 focus-visible:ring-teal/40 focus-visible:outline-none lg:rounded-xl lg:pr-2"
          >
            <span className="flex size-9 items-center justify-center rounded-full bg-forest text-xs font-bold text-forest-foreground">{initials}</span>
            <span className="hidden text-left lg:block"><span className="block text-sm font-bold leading-4 text-ink">{user?.fullName || "BisiPro user"}</span><span className="block text-xs text-ink-subtle capitalize">{normaliseRole(user?.role)}</span></span>
          </Link>
          <Button variant="ghost" size="icon-sm" onClick={logout} className="text-ink-subtle hover:bg-[#fdf0ef] dark:hover:bg-red-950/40 hover:text-[#bf403d] dark:hover:text-red-400" aria-label="Sign out"><LogOut /></Button>
        </div>
      </div>
    </header>
  )
}
