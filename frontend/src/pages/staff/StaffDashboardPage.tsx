import { keepPreviousData, useQuery } from "@tanstack/react-query"
import { type ReactNode, useState } from "react"
import { Link, useSearchParams } from "react-router-dom"
import { type Analytics, getAnalytics } from "@/api/staff"
import { ThumbsDown, ThumbsUp } from "lucide-react"
import { StaffListState } from "@/components/staff/StaffListState"
import { StaffPageHeader } from "@/components/staff/StaffPageHeader"
import { Button } from "@/components/ui/button"
import { useI18n } from "@/i18n"
import { cn } from "@/lib/utils"
import { useStaffT } from "@/staff/i18n"
import { rowLinkClass, selectClass, tableClass, tableHeadClass, tableRowClass } from "@/staff/styles"

// Palette tokens: turquoise (answered) against slate grey (unanswered) differ in hue and
// lightness, keep 3:1+ contrast on the white card and stay distinct for colour-blind readers.
const ANSWERED = "var(--field)"
const UNANSWERED = "var(--muted-foreground)"
const PERIODS = [7, 14, 30]
const PLOT_HEIGHT = 160
const REASONS = ["none", "wrong", "outdated", "unclear", "other"] as const
type Reason = (typeof REASONS)[number]

function Metric({ label, value, note, featured = false }: { label: string; value: ReactNode; note?: string; featured?: boolean }) {
  return (
    <div className={cn("min-w-0 bg-card p-3 sm:p-5", featured && "bg-field-tint")}>
      <dt className="text-sm font-semibold text-muted-foreground">{label}</dt>
      <dd className="mt-2 font-display text-4xl leading-none font-bold tabular-nums text-field-deep">{value}</dd>
      {note && <dd className="mt-2 text-xs text-muted-foreground">{note}</dd>}
    </div>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="min-w-0 border border-border border-t-2 border-t-ink bg-card p-4 sm:p-5">
      <h2 className="text-2xl">{title}</h2>
      <div className="mt-4">{children}</div>
    </section>
  )
}

function Legend() {
  const t = useStaffT()
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-2 text-sm text-muted-foreground">
      {[
        [ANSWERED, t("dash.answered")],
        [UNANSWERED, t("dash.unanswered")],
      ].map(([color, label]) => (
        <span key={label} className="flex items-center gap-1.5">
          <span className="inline-block size-2.5" style={{ background: color }} aria-hidden="true" />
          {label}
        </span>
      ))}
    </div>
  )
}

function PerDayChart({ data }: { data: Analytics["per_day"] }) {
  const t = useStaffT()
  const [active, setActive] = useState<number | null>(null)
  const max = Math.max(1, ...data.map((day) => day.questions))
  const ticks = [max, Math.round(max / 2), 0].filter((value, index, all) => all.indexOf(value) === index)

  return (
    <div>
      <Legend />
      <div className="mt-3 flex gap-2">
        <div className="relative w-8 shrink-0 text-right text-xs text-muted-foreground tabular-nums" style={{ height: PLOT_HEIGHT }} aria-hidden="true">
          {ticks.map((value) => (
            <span key={value} className="absolute right-0 -translate-y-1/2" style={{ top: PLOT_HEIGHT - (value / max) * PLOT_HEIGHT }}>
              {value}
            </span>
          ))}
        </div>
        <div className="relative flex-1">
          {ticks.map((value) => (
            <div
              key={value}
              className="absolute inset-x-0 border-t border-border/50"
              style={{ top: PLOT_HEIGHT - (value / max) * PLOT_HEIGHT }}
            />
          ))}
          <div className="relative flex items-end gap-0.5" style={{ height: PLOT_HEIGHT }}>
            {data.map((day, index) => {
              const unanswered = Math.min(day.unanswered, day.questions)
              const answered = day.questions - unanswered
              const label = `${day.date}: ${t("dash.questions")} ${day.questions}, ${t("dash.answered")} ${answered}, ${t("dash.unanswered")} ${unanswered}`
              return (
                <button
                  key={day.date}
                  type="button"
                  aria-label={label}
                  className="relative flex h-full min-w-0 flex-1 flex-col justify-end hover:bg-muted/40 focus-visible:bg-muted/60 focus-visible:-outline-offset-2"
                  onMouseEnter={() => setActive(index)}
                  onMouseLeave={() => setActive(null)}
                  onFocus={() => setActive(index)}
                  onBlur={() => setActive(null)}
                  onClick={() => setActive(index)}
                >
                  {unanswered > 0 && (
                    <span
                      className="mx-auto block w-full max-w-6"
                      style={{ height: (unanswered / max) * PLOT_HEIGHT, background: UNANSWERED, marginBottom: answered > 0 ? 2 : 0 }}
                    />
                  )}
                  {answered > 0 && (
                    <span
                      className="mx-auto block w-full max-w-6"
                      style={{ height: (answered / max) * PLOT_HEIGHT, background: ANSWERED }}
                    />
                  )}
                  {active === index && (
                    <span
                      role="tooltip"
                      className={cn("pointer-events-none absolute bottom-full z-10 mb-1 w-max bg-card px-2 py-1 text-left text-xs shadow-overlay", index < data.length / 2 ? "left-0" : "right-0")}
                    >
                      <span className="block font-medium">{day.date}</span>
                      <span className="block">
                        {t("dash.answered")}: {answered}
                      </span>
                      <span className="block">
                        {t("dash.unanswered")}: {unanswered}
                      </span>
                    </span>
                  )}
                </button>
              )
            })}
          </div>
          <div className="mt-1 flex justify-between text-xs text-muted-foreground tabular-nums">
            <span>{data[0]?.date.slice(5)}</span>
            <span>{data[data.length - 1]?.date.slice(5)}</span>
          </div>
        </div>
      </div>
      <details className="mt-4 border-t border-border text-sm">
        <summary className="cursor-pointer py-3 font-semibold text-primary">{t("dash.table")}</summary>
        <table className={tableClass}>
          <thead className={tableHeadClass}>
            <tr>
              <th scope="col">{t("dash.date")}</th>
              <th scope="col">{t("dash.questions")}</th>
              <th scope="col">{t("dash.unanswered")}</th>
            </tr>
          </thead>
          <tbody>
            {data.map((day) => (
              <tr key={day.date} className={tableRowClass}>
                <td>{day.date}</td>
                <td>{day.questions}</td>
                <td>{day.unanswered}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  )
}

function Bars({ rows }: { rows: { label: string; value: number }[] }) {
  const t = useStaffT()
  const max = Math.max(1, ...rows.map((row) => row.value))
  if (rows.every((row) => row.value === 0)) return <p className="text-sm text-muted-foreground">{t("dash.none")}</p>
  return (
    <ul className="space-y-2 text-sm">
      {rows.map((row) => (
        <li key={row.label} className="grid grid-cols-[minmax(5rem,1fr)_minmax(2rem,2fr)_auto] items-center gap-2">
          <span className="[overflow-wrap:anywhere]">{row.label}</span>
          <span className="h-2.5 bg-muted" aria-hidden="true">
            <span className="block h-full" style={{ width: `${(row.value / max) * 100}%`, background: ANSWERED }} />
          </span>
          <span className="text-right tabular-nums">{row.value}</span>
        </li>
      ))}
    </ul>
  )
}

export function StaffDashboardPage() {
  const t = useStaffT()
  const { t: chatT } = useI18n()
  const [params, setParams] = useSearchParams()
  const days = PERIODS.find((value) => String(value) === params.get("days")) ?? 7

  const report = useQuery({
    queryKey: ["staff", "analytics", days],
    queryFn: ({ signal }) => getAnalytics(days, signal),
    placeholderData: keepPreviousData,
  })

  const header = (
    <StaffPageHeader
      title={t("dash.title")}
      description={t("dash.lead")}
      actions={
        <select
          aria-label={t("inbox.period")}
          className={selectClass}
          value={days}
          onChange={(event) => setParams({ days: event.target.value }, { replace: true })}
        >
          {PERIODS.map((value) => (
            <option key={value} value={value}>
              {t("inbox.days", { days: value })}
            </option>
          ))}
        </select>
      }
    />
  )

  if (report.isPending) return <>{header}<StaffListState kind="loading">{t("common.loading")}</StaffListState></>
  if (report.isError) {
    return (
      <>
        {header}
        <StaffListState kind="error" action={<Button variant="outline" size="sm" onClick={() => report.refetch()}>{t("common.retry")}</Button>}>
          {t("common.error")}
        </StaffListState>
      </>
    )
  }

  const data = report.data
  const answered = Math.max(0, data.questions - data.unanswered)
  const share = (value: number) => (data.questions ? `${Math.round((value / data.questions) * 100)}%` : "—")

  return (
    <div>
      {header}
      <dl className="mt-6 grid grid-cols-2 gap-px border border-border border-t-2 border-t-ink bg-border @2xl:grid-cols-[1.2fr_1fr_1fr_1fr]">
        <Metric label={t("dash.questions")} value={String(data.questions)} note={`${t("dash.sessions")}: ${data.sessions}`} featured />
        <Metric label={t("dash.answered")} value={share(answered)} note={String(answered)} />
        <Metric label={t("dash.unanswered")} value={share(data.unanswered)} note={String(data.unanswered)} />
        <Metric
          label={t("dash.ratings")}
          note={data.ratings.up + data.ratings.down ? t("dash.helpfulShare", { share: `${Math.round((data.ratings.up / (data.ratings.up + data.ratings.down)) * 100)}%` }) : undefined}
          value={
            <span className="inline-flex flex-wrap items-center gap-x-3 gap-y-1 text-3xl">
              <span className="inline-flex items-center gap-1.5">
                <ThumbsUp className="size-5 text-primary" aria-hidden="true" />
                <span className="sr-only">{chatT("chat.helpful")}:</span>
                {data.ratings.up}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ThumbsDown className="size-5 text-muted-foreground" aria-hidden="true" />
                <span className="sr-only">{chatT("chat.notHelpful")}:</span>
                {data.ratings.down}
              </span>
            </span>
          }
        />
      </dl>

      <div className="mt-6 grid items-start gap-4 @3xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <Section title={t("dash.perDay")}>
          {data.questions ? <PerDayChart data={data.per_day} /> : <p className="text-sm text-muted-foreground">{t("dash.none")}</p>}
        </Section>
        <Section title={t("dash.topQuestions")}>
          {data.top_questions.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t("dash.none")}</p>
          ) : (
            <ol className="divide-y divide-border border-y border-border text-sm">
              {data.top_questions.map((row) => (
                <li key={row.question} className="flex justify-between gap-3 py-3">
                  <span className="min-w-0 break-words">{row.question}</span>
                  <span className="shrink-0 tabular-nums text-muted-foreground">{row.count}</span>
                </li>
              ))}
            </ol>
          )}
        </Section>
        <Section title={t("dash.topSources")}>
          {data.top_sources.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t("dash.none")}</p>
          ) : (
            <ol className="divide-y divide-border border-y border-border text-sm">
              {data.top_sources.map((row) => (
                <li key={row.faq_id} className="flex justify-between gap-3 py-3">
                  <Link to={`/staff/faq/${row.faq_id}`} className={rowLinkClass}>
                    <span className="text-muted-foreground">{row.faq_id}</span> {row.question}
                  </Link>
                  <span className="shrink-0 tabular-nums text-muted-foreground">{row.count}</span>
                </li>
              ))}
            </ol>
          )}
        </Section>
        <div className="grid gap-4">
          <Section title={t("dash.languages")}>
            <Bars rows={(["kk", "ru", "en"] as const).map((language) => ({ label: language.toUpperCase(), value: data.languages[language] ?? 0 }))} />
          </Section>
          <Section title={t("dash.reasons")}>
            <Bars
              rows={Object.entries(data.down_reasons).map(([reason, value]) => ({
                label: REASONS.includes(reason as Reason) ? t(`dash.reason.${reason as Reason}`) : reason,
                value,
              }))}
            />
          </Section>
        </div>
      </div>
    </div>
  )
}
