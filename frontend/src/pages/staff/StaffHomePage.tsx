import { ArrowRight } from "lucide-react"
import { Link } from "react-router-dom"
import { StaffPageHeader } from "@/components/staff/StaffPageHeader"
import { useStaffT } from "@/staff/i18n"
import { useStaffNav } from "@/staff/nav"
import { useStaffMe } from "@/staff/session"

export function StaffHomePage() {
  const t = useStaffT()
  const groups = useStaffNav()
  const { data: user } = useStaffMe()

  return (
    <div>
      <StaffPageHeader title={t("staff.welcome", { name: user?.name ?? "" })} description={t("staff.welcomeText")} />
      <div className="mt-8 grid gap-8 xl:grid-cols-2">
        {groups.map((group) => (
          <section key={group.title}>
            <h2 className="mb-3 text-2xl">{t(group.title)}</h2>
            <ul className="divide-y divide-border border-y border-border border-t-2 border-t-ink bg-card">
              {group.items.map(({ to, label, description, icon: Icon }) => (
                <li key={to}>
                  <Link to={to} className="group flex items-center gap-3 p-4 transition-colors hover:bg-secondary/60 sm:gap-4">
                    <span className="grid size-10 shrink-0 place-items-center bg-field-tint text-primary">
                      <Icon className="size-5" aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold text-ink">{t(label)}</span>
                      <span className="mt-0.5 block text-sm text-muted-foreground">{t(description)}</span>
                    </span>
                    <ArrowRight className="size-4 shrink-0 text-primary motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  )
}
