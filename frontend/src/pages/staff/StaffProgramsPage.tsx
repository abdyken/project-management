import { keepPreviousData, useQuery } from "@tanstack/react-query"
import { Plus, Search } from "lucide-react"
import { useDeferredValue } from "react"
import { Link, useSearchParams } from "react-router-dom"
import { listStaffPrograms } from "@/api/staff"
import { StaffListState } from "@/components/staff/StaffListState"
import { StaffPageHeader } from "@/components/staff/StaffPageHeader"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useStaffLanguage, useStaffT } from "@/staff/i18n"
import { filterBarClass, rowLinkClass, selectClass, tableClass, tableHeadClass, tableRowClass } from "@/staff/styles"

const DEGREES = ["bachelor", "master", "phd"] as const

export function StaffProgramsPage() {
  const t = useStaffT()
  const language = useStaffLanguage()
  const [params, setParams] = useSearchParams()
  const q = params.get("q") ?? ""
  const degree = params.get("degree_level") ?? ""
  const active = params.get("active") ?? ""
  const deferredQ = useDeferredValue(q)

  const setParam = (name: string, value: string) => {
    const next = new URLSearchParams(params)
    if (value) next.set(name, value)
    else next.delete(name)
    setParams(next, { replace: true })
  }

  const programs = useQuery({
    queryKey: ["staff", "programs", "list", deferredQ, degree, active],
    queryFn: ({ signal }) =>
      listStaffPrograms(
        { q: deferredQ.trim() || undefined, degree_level: degree || undefined, active: active || undefined },
        signal,
      ),
    placeholderData: keepPreviousData,
  })

  return (
    <div>
      <StaffPageHeader
        title={t("cat.title")}
        description={t("cat.lead")}
        actions={
          <Button asChild>
            <Link to="/staff/programs/new">
              <Plus aria-hidden="true" />
              {t("cat.new")}
            </Link>
          </Button>
        }
      />

      <div className={filterBarClass}>
        <div className="relative min-w-0 sm:flex-1">
          <Search className="pointer-events-none absolute top-3 left-3 size-5 text-primary" aria-hidden="true" />
          <Input
            type="search"
            aria-label={t("cat.search")}
            placeholder={t("cat.search")}
            value={q}
            onChange={(event) => setParam("q", event.target.value)}
            className="pl-10"
          />
        </div>
        <select aria-label={t("cat.col.degree")} className={selectClass} value={degree} onChange={(event) => setParam("degree_level", event.target.value)}>
          <option value="">{t("cat.allDegrees")}</option>
          {DEGREES.map((value) => (
            <option key={value} value={value}>
              {t(`edit.degree.${value}`)}
            </option>
          ))}
        </select>
        <select aria-label={t("prog.active")} className={selectClass} value={active} onChange={(event) => setParam("active", event.target.value)}>
          <option value="">{t("cat.allStates")}</option>
          <option value="true">{t("cat.activeOnly")}</option>
          <option value="false">{t("cat.archivedOnly")}</option>
        </select>
      </div>

      {programs.isPending ? (
        <StaffListState kind="loading">{t("common.loading")}</StaffListState>
      ) : programs.isError ? (
        <StaffListState
          kind="error"
          action={<Button variant="outline" size="sm" onClick={() => programs.refetch()}>{t("common.retry")}</Button>}
        >
          {t("common.error")}
        </StaffListState>
      ) : (
        <>
          <p role="status" className="mt-6 text-sm font-semibold text-muted-foreground">
            {t("cat.count", { count: programs.data.items.length })}
          </p>
          {programs.data.items.length === 0 ? (
            <StaffListState kind="empty">{t("cat.empty")}</StaffListState>
          ) : (
            <div className="mt-3">
              <table className={tableClass}>
                <thead className={tableHeadClass}>
                  <tr>
                    <th scope="col" className="hidden @2xl:table-cell">{t("cat.col.code")}</th>
                    <th scope="col">{t("cat.col.title")}</th>
                    <th scope="col" className="hidden @2xl:table-cell">{t("cat.col.degree")}</th>
                    <th scope="col" className="hidden @2xl:table-cell">{t("cat.col.documents")}</th>
                    <th scope="col" className="hidden @2xl:table-cell">{t("faq.col.updated")}</th>
                  </tr>
                </thead>
                <tbody>
                  {programs.data.items.map((program) => (
                    <tr key={program.program_id} className={tableRowClass}>
                      <td className="hidden text-xs text-muted-foreground [overflow-wrap:anywhere] @2xl:table-cell">{program.program_id}</td>
                      <td>
                        <Link to={`/staff/programs/${program.program_id}`} className={rowLinkClass} lang={language === "kk" && program.title_kk ? "kk" : "en"}>
                          {(language === "kk" && program.title_kk) || program.title}
                        </Link>
                        {!program.is_active && (
                          <span className="ml-2 inline-block bg-muted px-1.5 py-0.5 text-xs text-muted-foreground">{t("cat.archived")}</span>
                        )}
                        <span className="mt-1 block text-xs text-muted-foreground">{program.faculty}</span>
                        <div className="mt-2 space-y-1 text-xs text-muted-foreground @2xl:hidden">
                          <p className="[overflow-wrap:anywhere]">
                            {program.program_id} · {t(`edit.degree.${program.degree_level as (typeof DEGREES)[number]}`)}
                          </p>
                          <p>{t("cat.col.documents")}: {program.documents_local} / {program.documents_international}</p>
                          {program.updated_at && <p>{t("faq.col.updated")}: {program.updated_at.slice(0, 10)} {program.updated_by}</p>}
                        </div>
                      </td>
                      <td className="hidden whitespace-nowrap @2xl:table-cell">{t(`edit.degree.${program.degree_level as (typeof DEGREES)[number]}`)}</td>
                      <td className="hidden whitespace-nowrap tabular-nums @2xl:table-cell">
                        {program.documents_local} / {program.documents_international}
                      </td>
                      <td className="hidden text-xs text-muted-foreground @2xl:table-cell">
                        {program.updated_at ? (
                          <time dateTime={program.updated_at.slice(0, 10)} className="whitespace-nowrap">{program.updated_at.slice(0, 10)}</time>
                        ) : "—"}
                        {program.updated_by ? <span className="block [overflow-wrap:anywhere]">{program.updated_by}</span> : null}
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
