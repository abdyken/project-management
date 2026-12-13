import { keepPreviousData, useQuery } from "@tanstack/react-query"
import { ArrowRight } from "lucide-react"
import { Link, useSearchParams } from "react-router-dom"
import { listStaffApplications, STAFF_PAGE, type StaffQueueFilter } from "@/api/applications"
import { allProgramsQuery } from "@/api/programs"
import { StatusBadge } from "@/components/applications/StatusBadge"
import { Field } from "@/components/guidance/fields"
import { StaffListState } from "@/components/staff/StaffListState"
import { StaffPageHeader } from "@/components/staff/StaffPageHeader"
import { Button } from "@/components/ui/button"
import { useI18n } from "@/i18n"
import { staffErrorKey, useStaffDate, useStaffT, type StaffKey } from "@/staff/i18n"
import { filterBarClass, selectClass } from "@/staff/styles"

const FILTERS: StaffQueueFilter[] = ["open", "submitted", "in_review", "needs_changes", "accepted", "rejected", "all"]

function filterLabel(filter: StaffQueueFilter): StaffKey {
  return filter === "open" ? "app.filter.open" : filter === "all" ? "app.filter.all" : `app.status.${filter}`
}

// US33: submitted applications, oldest first.
export function StaffApplicationsPage() {
  const t = useStaffT()
  const date = useStaffDate()
  const { programTitle } = useI18n()
  const [params, setParams] = useSearchParams()
  const status = FILTERS.find((value) => value === params.get("status")) ?? "open"
  const programId = params.get("program") ?? ""
  const offset = Math.max(0, Math.floor(Number(params.get("offset")) || 0))
  const setParam = (values: Record<string, string>) => {
    const next = new URLSearchParams(params)
    for (const [name, value] of Object.entries(values)) {
      if (value) next.set(name, value)
      else next.delete(name)
    }
    setParams(next, { replace: true })
  }
  const programs = useQuery({ ...allProgramsQuery, staleTime: 5 * 60_000 })
  const queue = useQuery({
    queryKey: ["staff", "applications", status, programId, offset],
    queryFn: ({ signal }) => listStaffApplications(status, programId, offset, signal),
    placeholderData: keepPreviousData,
    staleTime: 0,
  })
  const total = queue.data?.total ?? 0
  const pastTheEnd = queue.data !== undefined && queue.data.items.length === 0 && offset > 0 && total > 0

  return (
    <div>
      <StaffPageHeader title={t("app.title")} description={t("app.lead")} />
      <div className={filterBarClass}>
        <div className="min-w-0 sm:min-w-48">
          <Field label={t("app.filter")}>
            <select className={`${selectClass} w-full`} value={status} onChange={(event) => setParam({ status: event.target.value, offset: "" })}>
              {FILTERS.map((value) => (
                <option key={value} value={value}>
                  {t(filterLabel(value))}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <div className="min-w-0 sm:flex-1">
          <Field label={t("app.program")}>
            <select
              className={`${selectClass} w-full`}
              value={programId}
              onChange={(event) => setParam({ program: event.target.value, offset: "" })}
            >
              <option value="">{t("app.program.all")}</option>
              {(programs.data?.programs ?? []).map((program) => (
                <option key={program.program_id} value={program.program_id}>
                  {program.program_id} · {programTitle(program)}
                </option>
              ))}
            </select>
          </Field>
        </div>
      </div>
      {queue.isError && (
        <StaffListState kind="error" action={<Button variant="outline" size="sm" onClick={() => queue.refetch()}>{t("common.retry")}</Button>}>
          {t(staffErrorKey(queue.error))}
        </StaffListState>
      )}
      {queue.isPending && <StaffListState kind="loading">{t("common.loading")}</StaffListState>}
      {pastTheEnd ? (
        <StaffListState kind="empty" action={<Button variant="outline" size="sm" onClick={() => setParam({ offset: "" })}>{t("app.firstPage")}</Button>}>
          {t("app.pageEmpty")}
        </StaffListState>
      ) : (
        queue.data && queue.data.items.length === 0 && (
          <StaffListState kind="empty">{t(status === "open" && !programId ? "app.emptyOpen" : "app.empty")}</StaffListState>
        )
      )}
      {queue.data && queue.data.items.length > 0 && (
        <ul aria-busy={queue.isFetching} className="mt-6 divide-y divide-border border-y border-border border-t-2 border-t-ink bg-card">
          {queue.data.items.map((item) => (
            <li key={item.id} className="grid items-center gap-4 p-4 sm:grid-cols-[minmax(0,1fr)_auto]">
              <div className="min-w-0">
                <p className="text-xs text-muted-foreground">
                  #{item.id} · {item.program.program_id} · {t(`app.type.${item.applicant_type}`)}
                </p>
                <p className="mt-1 font-semibold [overflow-wrap:anywhere]">{item.full_name ?? item.applicant_email}</p>
                {item.full_name && <p className="text-sm text-muted-foreground [overflow-wrap:anywhere]">{item.applicant_email}</p>}
                <p className="text-sm text-muted-foreground [overflow-wrap:anywhere]">{programTitle(item.program)}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {item.submitted_at && <>{t("app.submitted", { date: date(item.submitted_at) })} · </>}
                  {t("app.documents", { count: item.documents })}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 sm:justify-end">
                <StatusBadge status={item.status} label={t(`app.status.${item.status}`)} />
                <Button asChild variant="outline" size="sm">
                  <Link to={`/staff/applications/${item.id}`}>
                    {t("app.open")}
                    <span className="sr-only"> #{item.id}</span>
                    <ArrowRight aria-hidden="true" />
                  </Link>
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {total > STAFF_PAGE && (
        <div className="mt-4 flex gap-3">
          <Button variant="outline" size="sm" disabled={offset === 0} onClick={() => setParam({ offset: String(Math.max(0, offset - STAFF_PAGE)) })}>
            {t("app.previous")}
          </Button>
          <Button variant="outline" size="sm" disabled={offset + STAFF_PAGE >= total} onClick={() => setParam({ offset: String(offset + STAFF_PAGE) })}>
            {t("app.next")}
          </Button>
        </div>
      )}
    </div>
  )
}
