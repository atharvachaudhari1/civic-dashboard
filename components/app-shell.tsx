"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Menu, Home, Map, FileText, Hospital } from "lucide-react"

type NavItem = {
  href: string
  label: string
  icon?: React.ComponentType<React.SVGProps<SVGSVGElement>>
}

const navItems: NavItem[] = [
  { href: "/", label: "Dashboard", icon: Home },
  { href: "/map", label: "Map", icon: Map },
  { href: "/reports", label: "Reports", icon: FileText },
  { href: "/hospitals", label: "Hospitals", icon: Hospital },
]

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const [open, setOpen] = React.useState(false)

  return (
    <div className="min-h-dvh">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/75">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              className="md:hidden"
              aria-label="Toggle navigation"
              onClick={() => setOpen((v) => !v)}
            >
              <Menu className="h-5 w-5" />
            </Button>
            <Link href="/" className="font-semibold tracking-tight text-pretty">
              Public Safety Dashboard
            </Link>
          </div>
          <div className="hidden md:flex items-center gap-2">
            {/* Placeholder for future actions (theme toggle, user menu) */}
            <Button variant="outline" size="sm">
              Feedback
            </Button>
          </div>
        </div>
      </header>

      {/* Layout */}
      <div className="mx-auto grid max-w-6xl grid-cols-1 md:grid-cols-[220px_1fr] gap-6 px-4 py-6">
        {/* Sidebar */}
        <aside aria-label="Primary" className="hidden md:block">
          <NavList pathname={pathname} />
        </aside>

        {/* Mobile drawer */}
        {open ? (
          <div className="md:hidden">
            <Card className="p-2">
              <NavList pathname={pathname} onSelect={() => setOpen(false)} />
            </Card>
          </div>
        ) : null}

        {/* Main */}
        <main className="min-w-0">{children}</main>
      </div>
    </div>
  )
}

function NavList({
  pathname,
  onSelect,
}: {
  pathname: string
  onSelect?: () => void
}) {
  return (
    <nav className="flex flex-col gap-1" aria-label="Main navigation">
      {navItems.map((item) => {
        const active = pathname === item.href
        const Icon = item.icon
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            onClick={onSelect}
            className={cn(
              "flex items-center gap-2 rounded-md px-3 py-2 text-sm transition-colors",
              active
                ? "bg-accent text-accent-foreground"
                : "text-muted-foreground hover:text-foreground hover:bg-muted",
            )}
          >
            {Icon ? <Icon className="h-4 w-4" /> : null}
            <span className="text-pretty">{item.label}</span>
          </Link>
        )
      })}
    </nav>
  )
}
