import { ArrowLeft } from "lucide-react"
import type { ReactNode } from "react"
import { Link } from "react-router-dom"

export function StaffBackLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link to={to} className="mb-4 inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-primary underline decoration-primary/35 hover:decoration-primary">
      <ArrowLeft className="size-4" aria-hidden="true" />
      {children}
    </Link>
  )
}
