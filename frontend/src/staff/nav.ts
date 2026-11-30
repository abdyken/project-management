import { BookOpen, ChartNoAxesColumn, ClipboardList, GraduationCap, Inbox, MessageSquareText, type LucideIcon } from "lucide-react"
import { useFeatures } from "@/api/features"
import type { StaffKey } from "@/staff/i18n"

type StaffNavItem = {
  to: string
  label: StaffKey
  description: StaffKey
  icon: LucideIcon
}

const STAFF_NAV_GROUPS: { title: StaffKey; items: StaffNavItem[] }[] = [
  {
    title: "nav.admissionsGroup",
    items: [
      { to: "/staff/applications", label: "nav.applications", description: "nav.about.applications", icon: ClipboardList },
      { to: "/staff/requests", label: "nav.requests", description: "nav.about.requests", icon: MessageSquareText },
    ],
  },
  {
    title: "nav.contentGroup",
    items: [
      { to: "/staff/programs", label: "nav.catalogue", description: "nav.about.catalogue", icon: GraduationCap },
      { to: "/staff/faq", label: "nav.faq", description: "nav.about.faq", icon: BookOpen },
      { to: "/staff/inbox", label: "nav.inbox", description: "nav.about.inbox", icon: Inbox },
      { to: "/staff/dashboard", label: "nav.dashboard", description: "nav.about.dashboard", icon: ChartNoAxesColumn },
    ],
  },
]

export function useStaffNav() {
  const features = useFeatures()
  return STAFF_NAV_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((item) => item.to !== "/staff/applications" || features.data?.applications === true),
  }))
}
