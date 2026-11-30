import { keepPreviousData, useQuery } from "@tanstack/react-query"
import { Plus, Search } from "lucide-react"
import { useDeferredValue } from "react"
import { Link, useSearchParams } from "react-router-dom"
import { type FaqStatus, listFaq } from "@/api/staff"
import { StatusBadge } from "@/components/staff/StatusBadge"
import { StaffListState } from "@/components/staff/StaffListState"
import { StaffPageHeader } from "@/components/staff/StaffPageHeader"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useStaffLanguage, useStaffT } from "@/staff/i18n"
import { filterBarClass, rowLinkClass, selectClass, tableClass, tableHeadClass, tableRowClass } from "@/staff/styles"

const STATUSES: FaqStatus[] = ["published", "draft", "retired"]

export function StaffFaqListPage() {
  const t = useStaffT()
  const language = useStaffLanguage()
  const [params, setParams] = useSearchParams()
  const q = params.get("q") ?? ""
  const status = (params.get("status") as FaqStatus | null) ?? undefined
  const category = params.get("category") ?? undefined
  const deferredQ = useDeferredValue(q)

  const setParam = (name: string, value: string) => {
    const next = new URLSearchParams(params)
    if (value) next.set(name, value)
    else next.delete(name)
    setParams(next, { replace: true })
  }

  const faq = useQuery({
    queryKey: ["staff", "faq", "list", deferredQ, status, category],
    queryFn: ({ signal }) => listFaq({ q: deferredQ.trim() || undefined, status, category }, signal),
    placeholderData: keepPreviousData,
  })

  return (
    <div>
      <StaffPageHeader
        title={t("faq.title")}
        description={t("faq.lead")}
        actions={
          <Button asChild>
            <Link to="/staff/faq/new">
              <Plus aria-hidden="true" />
              {t("faq.new")}
            </Link>
          </Button>
        }
      />

      <div className={filterBarClass}>
        <div className="relative min-w-0 sm:flex-1">
          <Search className="pointer-events-none absolute top-3 left-3 size-5 text-primary" aria-hidden="true" />
          <Input
            type="search"
            aria-label={t("faq.search")}
            placeholder={t("faq.search")}
            value={q}
            onChange={(event) => setParam("q", event.target.value)}
            className="pl-10"
          />
        </div>
        <select aria-label={t("faq.col.status")} className={selectClass} value={status ?? ""} onChange={(event) => setParam("status", event.target.value)}>
          <option value="">{t("faq.allStatuses")}</option>
          {STATUSES.map((value) => (
            <option key={value} value={value}>
              {t(`status.${value}`)}
            </option>
          ))}
        </select>
        <select aria-label={t("faq.col.category")} className={selectClass} value={category ?? ""} onChange={(event) => setParam("category", event.target.value)}>
          <option value="">{t("faq.allCategories")}</option>
          {faq.data?.categories.map((value) => (
            <option key={value} value={value}>
              {value}
            </option>
          ))}
        </select>
      </div>

      {faq.isPending ? (
        <StaffListState kind="loading">{t("common.loading")}</StaffListState>
      ) : faq.isError ? (
        <StaffListState
          kind="error"
          action={<Button variant="outline" size="sm" onClick={() => faq.refetch()}>{t("common.retry")}</Button>}
        >
          {t("common.error")}
        </StaffListState>
      ) : (
        <>
          <p role="status" className="mt-6 text-sm font-semibold text-muted-foreground">
            {t("faq.count", { count: faq.data.items.length })}
          </p>
          {faq.data.items.length === 0 ? (
            <StaffListState kind="empty">{t("faq.empty")}</StaffListState>
          ) : (
            <div className="mt-3">
              <table className={tableClass}>
                <thead className={tableHeadClass}>
                  <tr>
                    <th scope="col" className="hidden @2xl:table-cell">{t("faq.col.id")}</th>
                    <th scope="col">{t("faq.col.question")}</th>
                    <th scope="col" className="hidden @2xl:table-cell">{t("faq.col.category")}</th>
                    <th scope="col" className="hidden @2xl:table-cell">{t("faq.col.languages")}</th>
                    <th scope="col" className="hidden @2xl:table-cell">{t("faq.col.status")}</th>
                    <th scope="col" className="hidden @2xl:table-cell">{t("faq.col.updated")}</th>
                  </tr>
                </thead>
                <tbody>
                  {faq.data.items.map((item) => (
                    <tr key={item.faq_id} className={tableRowClass}>
                      <td className="hidden min-w-[4.5rem] text-xs text-muted-foreground @2xl:table-cell">{item.faq_id}</td>
                      <td>
                        <Link to={`/staff/faq/${item.faq_id}`} className={rowLinkClass} lang={language === "kk" && item.question_kk ? "kk" : "en"}>
                          {(language === "kk" && item.question_kk) || item.question}
                        </Link>
                        <p className="mt-1 text-xs text-muted-foreground [overflow-wrap:anywhere] @2xl:hidden">
                          {item.faq_id} · {item.category}
                        </p>
                        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 @2xl:hidden">
                          <StatusBadge status={item.status} />
                          <span className="text-xs text-muted-foreground">
                            {item.languages.join(" / ").toUpperCase()} · {item.last_update}
                            {item.updated_by ? <span className="block">{item.updated_by}</span> : null}
                          </span>
                        </div>
                      </td>
                      <td className="hidden text-muted-foreground [overflow-wrap:anywhere] @2xl:table-cell">{item.category}</td>
                      <td className="hidden text-xs whitespace-nowrap uppercase @2xl:table-cell">{item.languages.join(" · ")}</td>
                      <td className="hidden @2xl:table-cell">
                        <StatusBadge status={item.status} />
                      </td>
                      <td className="hidden text-xs text-muted-foreground @2xl:table-cell">
                        <time dateTime={item.last_update} className="whitespace-nowrap">{item.last_update}</time>
                        {item.updated_by ? <span className="block [overflow-wrap:anywhere]">{item.updated_by}</span> : null}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  )
}
