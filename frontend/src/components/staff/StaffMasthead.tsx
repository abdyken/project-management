import type { ReactNode } from "react"
import { Link } from "react-router-dom"
import { useStaffT } from "@/staff/i18n"

export function StaffMasthead({ children }: { children: ReactNode }) {
  const t = useStaffT()
  return (
    <header className="on-field bg-field">
      <a
        href="#staff-content"
        className="absolute top-2 left-2 z-50 -translate-y-24 bg-white px-4 py-2 font-semibold text-ink focus:translate-y-0"
      >
        {t("staff.skip")}
      </a>
      <div className="mx-auto flex min-h-16 max-w-[84rem] items-center justify-between gap-2 px-4 sm:gap-3 sm:px-6 lg:min-h-[4.5rem] lg:px-8">
        <Link to="/staff" className="flex min-h-11 shrink-0 items-center gap-3" aria-label={`SDU University · ${t("staff.title")}`}>
          <img src="/brand/sdu-lockup-white.svg" alt="" className="h-7 w-auto sm:h-8 lg:h-10" width={108} height={34} />
          <span aria-hidden="true" className="hidden h-7 w-px bg-field-foreground/40 sm:block" />
          <span aria-hidden="true" className="label hidden sm:block">{t("staff.title")}</span>
        </Link>
        {children}
      </div>
    </header>
  )
}
