import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { Link, useSearchParams } from "react-router-dom"
import { dismissInboxGroup, type InboxStatus, listInbox } from "@/api/staff"
import { StaffListState } from "@/components/staff/StaffListState"
import { StaffPageHeader } from "@/components/staff/StaffPageHeader"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { staffErrorKey, useStaffT } from "@/staff/i18n"
import { filterBarClass, rowLinkClass, selectClass } from "@/staff/styles"

const STATUSES: InboxStatus[] = ["new", "answered", "dismissed"]
const PERIODS = [7, 30, 90]

function shortDate(value: string) {
  return value.slice(0, 10)
}

export function StaffInboxPage() {
  const t = useStaffT()
  const queryClient = useQueryClient()
  const [params, setParams] = useSearchParams()
  const status = (STATUSES.find((value) => value === params.get("status")) ?? "new") as InboxStatus
  const days = PERIODS.find((value) => String(value) === params.get("days")) ?? 30

  const setParam = (name: string, value: string) => {
    const next = new URLSearchParams(params)
    next.set(name, value)
    setParams(next, { replace: true })
  }

  const inbox = useQuery({
    queryKey: ["staff", "inbox", status, days],
    queryFn: ({ signal }) => listInbox({ status, days }, signal),
    placeholderData: keepPreviousData,
  })

  const dismiss = useMutation({
    mutationFn: dismissInboxGroup,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["staff", "inbox"] }),
  })

  return (
    <div>
      <StaffPageHeader title={t("inbox.title")} description={t("inbox.lead")} />

      <div className={filterBarClass}>
        <div role="group" aria-label={t("inbox.statusFilter")} className="flex min-h-11 flex-wrap border border-input text-sm">
          {STATUSES.map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={status === value}
              onClick={() => setParam("status", value)}
              className={cn(
                "min-h-10 flex-1 px-2 py-1.5 font-semibold sm:px-3",
                status === value ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-secondary hover:text-foreground",
              )}
            >
              {t(`inbox.status.${value}`)}
            </button>
          ))}
        </div>
        <select aria-label={t("inbox.period")} className={selectClass} value={days} onChange={(event) => setParam("days", event.target.value)}>
          {PERIODS.map((value) => (
            <option key={value} value={value}>
              {t("inbox.days", { days: value })}
            </option>
          ))}
        </select>
      </div>

      {inbox.isPending ? (
        <StaffListState kind="loading">{t("common.loading")}</StaffListState>
      ) : inbox.isError ? (
        <StaffListState kind="error" action={<Button variant="outline" size="sm" onClick={() => inbox.refetch()}>{t("common.retry")}</Button>}>
          {t("common.error")}
        </StaffListState>
      ) : inbox.data.items.length === 0 ? (
        <StaffListState kind="empty">{t("inbox.empty")}</StaffListState>
      ) : (
        <>
          <p role="status" className="mt-6 text-sm font-semibold text-muted-foreground">
            {t("inbox.summary", { groups: inbox.data.items.length, asks: inbox.data.total_asks })}
          </p>
          <ul className="mt-3 divide-y divide-border border-y border-border border-t-2 border-t-ink bg-card">
            {inbox.data.items.map((group) => (
              <li key={group.key} className="flex flex-col justify-between gap-3 p-4 @2xl:flex-row @2xl:flex-wrap @2xl:items-start">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold [overflow-wrap:anywhere]" lang={group.language}>
                    {group.question}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {t("inbox.asked", { count: group.count })} · {t("inbox.lastAsked", { date: shortDate(group.last_asked) })} ·{" "}
                    <span className="uppercase">{group.language}</span>
                    {group.faq_id && (
                      <>
                        {" · "}
                        <Link to={`/staff/faq/${group.faq_id}`} className={rowLinkClass}>
                          {t("inbox.answeredBy", { faq: group.faq_id })}
                        </Link>
                      </>
                    )}
                  </p>
                </div>
                {status === "new" && (
                  <div className="flex gap-2">
                    <Button asChild size="sm">
                      <Link to={`/staff/faq/new?${new URLSearchParams({ question: group.question, inbox: group.key })}`}>
                        {t("inbox.answer")}
                      </Link>
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={dismiss.isPending}
                      onClick={() => dismiss.mutate(group.key)}
                    >
                      {t("inbox.dismiss")}
                    </Button>
                  </div>
                )}
                {dismiss.isError && dismiss.variables === group.key && (
                  <p role="alert" className="w-full text-xs text-destructive">
                    {t("inbox.dismissFailed", { message: t(staffErrorKey(dismiss.error)) })}
                  </p>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  )
}
