import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

type StaffPageHeaderProps = {
  title: ReactNode
  description?: ReactNode
  actions?: ReactNode
  className?: string
}

export function StaffPageHeader({ title, description, actions, className }: StaffPageHeaderProps) {
  return (
    <header className={cn("flex flex-wrap items-end justify-between gap-x-8 gap-y-4", className)}>
      <div className="min-w-0">
        <h1 className="text-4xl leading-[1.1] sm:text-5xl">{title}</h1>
        {description && <p className="mt-3 max-w-[64ch] text-base text-muted-foreground">{description}</p>}
      </div>
      {actions}
    </header>
  )
}
