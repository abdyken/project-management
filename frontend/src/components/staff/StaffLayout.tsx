import { LogOut } from "lucide-react"
import { Navigate, Outlet, useLocation, useNavigate } from "react-router-dom"
import { ErrorBoundary } from "@/components/common/ErrorBoundary"
import { LanguageSwitcher } from "@/components/layout/LanguageSwitcher"
import { Button } from "@/components/ui/button"
import { useStaffLanguage, useStaffT } from "@/staff/i18n"
import { isNotLoggedIn, useStaffLogout, useStaffMe } from "@/staff/session"
import { StaffMasthead } from "./StaffMasthead"
import { StaffMobileMenu, StaffNavigation } from "./StaffNavigation"

export function StaffLayout() {
  const t = useStaffT()
  const language = useStaffLanguage()
  const location = useLocation()
  const navigate = useNavigate()
  const me = useStaffMe()
  const logoutMutation = useStaffLogout()

  if (me.isPending) {
    return <p role="status" className="p-6 text-sm text-muted-foreground">{t("common.loading")}</p>
  }
  if (me.isError) {
    if (isNotLoggedIn(me.error)) {
      const next = encodeURIComponent(location.pathname + location.search)
      return <Navigate to={`/staff/login?next=${next}`} replace />
    }
    return (
      <div className="p-6 text-sm">
        <p role="alert">{t("common.error")}</p>
        <Button variant="outline" size="sm" className="mt-3" onClick={() => me.refetch()}>
          {t("common.retry")}
        </Button>
      </div>
    )
  }

  const user = me.data
  const role = t(`staff.role.${user.role}`)
  const onLogout = () => logoutMutation.mutate(undefined, { onSettled: () => navigate("/staff/login", { replace: true }) })

  return (
    <div lang={language} className="flex min-h-dvh flex-col">
      <StaffMasthead>
        <div className="flex items-center gap-2 sm:gap-4">
          <div className="hidden max-w-56 text-right text-sm leading-snug lg:block">
            <p className="truncate font-semibold" title={user.name}>{user.name}</p>
            <p className="text-xs text-field-muted">{role}</p>
          </div>
          <LanguageSwitcher tone="field" className="max-sm:[&>button]:min-w-8 max-sm:[&>button]:px-1" />
          <Button
            variant="onField"
            size="icon"
            className="border-field-foreground/55 max-sm:size-10 sm:w-auto sm:px-3"
            aria-label={t("staff.logout")}
            onClick={onLogout}
            disabled={logoutMutation.isPending}
          >
            <LogOut aria-hidden="true" />
            <span className="hidden sm:inline">{t("staff.logout")}</span>
          </Button>
          <StaffMobileMenu name={user.name} role={role} />
        </div>
      </StaffMasthead>
      <div className="mx-auto grid w-full max-w-[84rem] flex-1 grid-cols-[minmax(0,1fr)] lg:grid-cols-[15.5rem_minmax(0,1fr)] lg:px-8">
        <aside className="hidden border-r border-border py-8 pr-4 lg:block">
          <StaffNavigation />
        </aside>
        <main id="staff-content" tabIndex={-1} className="@container min-w-0 px-4 pt-8 pb-16 sm:px-6 lg:pr-0 lg:pl-10">
          <ErrorBoundary key={location.pathname}>
            <Outlet />
          </ErrorBoundary>
        </main>
      </div>
    </div>
  )
}
