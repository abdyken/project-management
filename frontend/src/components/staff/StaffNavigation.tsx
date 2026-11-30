import * as Dialog from "@radix-ui/react-dialog"
import { ArrowUpRight, House, Menu, X, type LucideIcon } from "lucide-react"
import { useEffect, useState } from "react"
import { Link, NavLink } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { useStaffLanguage, useStaffT } from "@/staff/i18n"
import { useStaffNav } from "@/staff/nav"

function NavigationLink({ to, label, icon: Icon, end, insideDialog }: {
  to: string
  label: string
  icon: LucideIcon
  end?: boolean
  insideDialog?: boolean
}) {
  const link = (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) => cn(
        "flex min-h-11 items-center gap-3 px-3 py-2 text-sm transition-colors",
        isActive ? "bg-secondary font-semibold text-field-deep" : "text-ink hover:bg-muted",
      )}
    >
      <Icon className="size-[18px] shrink-0 text-primary" aria-hidden="true" />
      <span>{label}</span>
    </NavLink>
  )
  return insideDialog ? <Dialog.Close asChild>{link}</Dialog.Close> : link
}

export function StaffNavigation({ insideDialog = false }: { insideDialog?: boolean }) {
  const t = useStaffT()
  const groups = useStaffNav()

  return (
    <nav aria-label={t("staff.title")}>
      <NavigationLink to="/staff" label={t("nav.home")} icon={House} end insideDialog={insideDialog} />
      {groups.map((group) => (
        <div key={group.title} className="mt-5">
          <p className="px-3 pb-1.5 text-xs font-semibold text-muted-foreground">{t(group.title)}</p>
          <ul className="space-y-0.5">
            {group.items.map(({ to, label, icon }) => (
              <li key={to}>
                <NavigationLink to={to} label={t(label)} icon={icon} insideDialog={insideDialog} />
              </li>
            ))}
          </ul>
        </div>
      ))}
      <div className="mt-5 border-t border-border pt-2">
        <Link to="/" className="flex min-h-11 items-center gap-3 px-3 py-2 text-sm text-ink hover:bg-muted">
          <ArrowUpRight className="size-[18px] text-primary" aria-hidden="true" />
          {t("staff.backToPortal")}
        </Link>
      </div>
    </nav>
  )
}

export function StaffMobileMenu({ name, role }: { name: string; role: string }) {
  const t = useStaffT()
  const language = useStaffLanguage()
  const [open, setOpen] = useState(false)
  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 64rem)")
    const closeOnDesktop = (event: MediaQueryListEvent) => {
      if (event.matches) setOpen(false)
    }
    desktop.addEventListener("change", closeOnDesktop)
    return () => desktop.removeEventListener("change", closeOnDesktop)
  }, [])

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        <Button variant="onField" size="icon" className="border-field-foreground/55 max-sm:size-10 lg:hidden" aria-label={t("nav.menu")}>
          <Menu className="size-5" aria-hidden="true" />
        </Button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-ink/35" />
        <Dialog.Content
          aria-describedby={undefined}
          lang={language}
          className="fixed inset-y-0 right-0 z-50 flex w-[min(100%,24rem)] flex-col overflow-y-auto bg-card shadow-overlay"
        >
          <div className="on-field flex min-h-16 items-center justify-between gap-4 bg-field px-4 py-2">
            <Dialog.Title className="font-heading text-2xl">{t("staff.title")}</Dialog.Title>
            <Dialog.Close asChild>
              <Button variant="onField" size="icon" className="border-field-foreground/55" aria-label={t("nav.closeMenu")}>
                <X className="size-5" aria-hidden="true" />
              </Button>
            </Dialog.Close>
          </div>
          <div className="border-b border-border px-5 py-4 leading-snug">
            <p className="font-semibold break-words">{name}</p>
            <p className="mt-1 text-sm text-muted-foreground">{role}</p>
          </div>
          <div className="p-3">
            <StaffNavigation insideDialog />
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
