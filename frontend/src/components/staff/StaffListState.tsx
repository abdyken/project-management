import { CircleAlert, ListFilter } from "lucide-react"
import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

type StaffListStateProps = {
  kind: "loading" | "empty" | "error"
  children: ReactNode
  action?: ReactNode
}

export function StaffListState({ kind, children, action }: StaffListStateProps) {
  const Icon = kind === "error" ? CircleAlert : ListFilter
  return (
    <div className="mt-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border border-border bg-card p-4 sm:p-5">
      <p
        role={kind === "error" ? "alert" : kind === "loading" ? "status" : undefined}
        className={cn("flex items-center gap-3 text-sm", kind === "error" ? "text-destructive" : "text-muted-foreground")}
      >
        {kind !== "loading" && <Icon className="size-5 shrink-0" aria-hidden="true" />}
        {children}
      </p>
      {action}
    </div>
  )
}
