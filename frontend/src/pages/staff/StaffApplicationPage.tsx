import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { Download } from "lucide-react"
import { useRef, useState, type FormEvent, type RefObject } from "react"
import { useParams } from "react-router-dom"
import {
  documentUrl,
  getStaffApplication,
  setApplicationStatus,
  type ApplicationStatus,
  type StaffApplication,
  type StaffStatusChange,
} from "@/api/applications"
import { StatusBadge } from "@/components/applications/StatusBadge"
import { fieldClass } from "@/components/guidance/fields"
import { StaffBackLink } from "@/components/staff/StaffBackLink"
import { StaffListState } from "@/components/staff/StaffListState"
import { StaffPageHeader } from "@/components/staff/StaffPageHeader"
import { Button } from "@/components/ui/button"
import { isApiError } from "@/api/errors"
import { useI18n } from "@/i18n"
import { fileSize } from "@/lib/files"
import { staffErrorKey, useStaffDate, useStaffLanguage, useStaffT, type StaffKey } from "@/staff/i18n"
import { editorPanelClass, selectClass } from "@/staff/styles"

// Same rules as the API (ADR 0002).
const NEXT: Partial<Record<ApplicationStatus, StaffStatusChange[]>> = {
  submitted: ["in_review", "needs_changes", "accepted", "rejected"],
  in_review: ["needs_changes", "accepted", "rejected"],
}
const NOTE_REQUIRED: StaffStatusChange[] = ["needs_changes", "rejected"]
const FIELDS = ["full_name", "date_of_birth", "citizenship", "phone", "education_level", "graduation_year", "exam_total"] as const

function Decide({ application, statusBox, onSaved }: { application: StaffApplication; statusBox: RefObject<HTMLDivElement | null>; onSaved: (text: string) => void }) {
  const t = useStaffT()
  const cache = useQueryClient()
  const options = NEXT[application.status] ?? []
  const [status, setStatus] = useState<StaffStatusChange>(options[0] ?? "in_review")
  const [note, setNote] = useState("")
  const change = useMutation({
    mutationFn: () => setApplicationStatus(application.id, status, note),
    onSuccess: (updated) => {
      cache.setQueryData(["staff", "applications", "detail", application.id], updated)
      void cache.invalidateQueries({ queryKey: ["staff", "applications"], exact: false })
      setNote("")
      // The form is replaced for the new status: announce the result and move focus to it.
      onSaved(t("app.statusSaved", { status: t(`app.status.${updated.status}`) }))
      window.setTimeout(() => statusBox.current?.focus())
    },
    onError: (error) => {
      // Someone else changed it first: show the current state.
      if (isApiError(error) && error.code === "INVALID_STATUS_CHANGE") void cache.invalidateQueries({ queryKey: ["staff", "applications", "detail", application.id] })
    },
  })
  if (options.length === 0) return <p className="mt-6 border border-border bg-field-tint p-4 text-sm text-field-deep">{t(application.status === "needs_changes" ? "app.waitingApplicant" : "app.closed")}</p>
  const needsNote = NOTE_REQUIRED.includes(status) && !note.trim()
  function onSubmit(event: FormEvent) {
    event.preventDefault()
    change.mutate()
  }
  return (
    <form onSubmit={onSubmit} className={editorPanelClass} aria-labelledby="decide-title">
      <h2 id="decide-title" className="text-2xl">
        {t("app.decide")}
      </h2>
      <div className="mt-4 space-y-2 text-sm">
        <label htmlFor="application-status" className="block font-semibold">
          {t("app.newStatus")}
        </label>
        <select id="application-status" className={`${selectClass} max-w-full`} value={status} onChange={(event) => setStatus(event.target.value as StaffStatusChange)}>
          {options.map((value) => (
            <option key={value} value={value}>
              {t(`app.status.${value}`)}
            </option>
          ))}
        </select>
      </div>
      <div className="mt-4 max-w-2xl space-y-2 text-sm">
        <label htmlFor="application-note" className="block font-semibold">
          {t("app.note")}
        </label>
        <textarea
          id="application-note"
          className={fieldClass}
          rows={4}
          maxLength={2000}
          aria-describedby="application-note-hint"
          required={NOTE_REQUIRED.includes(status)}
          value={note}
          onChange={(event) => setNote(event.target.value)}
        />
        <p id="application-note-hint" className="text-xs text-muted-foreground">
          {t("app.noteHint")}
        </p>
      </div>
      <Button className="mt-4" disabled={needsNote || change.isPending}>
        {change.isPending ? t("app.saving") : t("app.save")}
      </Button>
      {change.isError && (
        <p role="alert" className="mt-3 text-sm text-destructive">
          {t(staffErrorKey(change.error))}
        </p>
      )}
    </form>
  )
}

function value(t: ReturnType<typeof useStaffT>, application: StaffApplication, field: (typeof FIELDS)[number]) {
  const raw = application[field]
  if (raw === null || raw === "") return t("app.empty.value")
  if (field === "education_level") return t(`app.edu.${raw}` as StaffKey)
  return String(raw)
}

export function StaffApplicationPage() {
  const t = useStaffT()
  const { programTitle } = useI18n()
  const language = useStaffLanguage()
  const date = useStaffDate()
  const statusBox = useRef<HTMLDivElement>(null)
  const [saved, setSaved] = useState("")
  const raw = useParams().applicationId ?? ""
  const id = /^[1-9][0-9]{0,15}$/.test(raw) ? Number(raw) : null
  const query = useQuery({
    queryKey: ["staff", "applications", "detail", id],
    queryFn: ({ signal }) => getStaffApplication(id as number, signal),
    enabled: id !== null,
    staleTime: 0,
  })
  const application = query.data
  if (!application) {
    const notFound = id === null || (isApiError(query.error) && query.error.status === 404)
    return (
      <div>
        <StaffBackLink to="/staff/applications">{t("app.back")}</StaffBackLink>
        {notFound ? (
          <p role="alert" className="mt-6 text-sm">
            {t("app.notFound")}
          </p>
        ) : query.isPending ? (
          <StaffListState kind="loading">{t("common.loading")}</StaffListState>
        ) : (
          <StaffListState kind="error" action={<Button variant="outline" size="sm" onClick={() => query.refetch()}>{t("common.retry")}</Button>}>
            {t(staffErrorKey(query.error))}
          </StaffListState>
        )}
      </div>
    )
  }
  const requirementIds = new Set(application.requirements.map((item) => item.id))
  const groups = [
    ...application.requirements.map((requirement) => ({
      key: String(requirement.id),
      name: requirement.name,
      documents: application.documents.filter((document) => document.requirement_id === requirement.id),
    })),
    {
      key: "other",
      name: t("app.docs.other"),
      documents: application.documents.filter((document) => document.requirement_id === null || !requirementIds.has(document.requirement_id)),
    },
  ].filter((group) => group.documents.length > 0)

  return (
    <div className="max-w-5xl">
      <StaffBackLink to="/staff/applications">{t("app.back")}</StaffBackLink>
      <StaffPageHeader
        title={application.full_name ?? application.applicant_email}
        description={programTitle(application.program)}
        className="[overflow-wrap:anywhere]"
      />
      <p className="mt-3 text-sm text-muted-foreground">
        #{application.id} · {application.program.program_id} · {t(`app.type.${application.applicant_type}`)}
      </p>
      <div ref={statusBox} tabIndex={-1} className="mt-4 flex flex-wrap items-center gap-3 text-sm">
        <StatusBadge status={application.status} label={t(`app.status.${application.status}`)} />
        {application.submitted_at && <span className="text-muted-foreground">{t("app.submitted", { date: date(application.submitted_at) })}</span>}
        <span role="status" className="sr-only">
          {saved}
        </span>
      </div>
      {application.staff_note && (
        <div className="mt-4 bg-field-tint p-4 text-sm">
          {/* After a resubmission the note is from the earlier review, not about the current version. */}
          <p className="font-medium">{t(["submitted", "in_review"].includes(application.status) ? "app.previousNote" : "app.currentNote")}</p>
          <p className="mt-1 whitespace-pre-wrap break-words">{application.staff_note}</p>
        </div>
      )}

      <section className={editorPanelClass}>
        <h2 className="text-2xl">{t("app.form")}</h2>
        <dl className="mt-4 divide-y divide-border border-y border-border text-sm [&>div]:grid [&>div]:gap-x-4 [&>div]:gap-y-1 [&>div]:py-2 sm:[&>div]:grid-cols-[13rem_minmax(0,1fr)]">
          <div>
            <dt className="text-muted-foreground">{t("app.field.email")}</dt>
            <dd className="[overflow-wrap:anywhere]">{application.applicant_email}</dd>
          </div>
          {FIELDS.map((field) => (
            <div key={field}>
              <dt className="text-muted-foreground">{t(`app.field.${field}`)}</dt>
              <dd className="break-words">{value(t, application, field)}</dd>
            </div>
          ))}
          <div>
            <dt className="text-muted-foreground">{t("app.field.consent")}</dt>
            <dd>{t(application.consent ? "app.yes" : "app.no")}</dd>
          </div>
        </dl>
      </section>

      <section className={editorPanelClass}>
        <h2 className="text-2xl">{t("app.docs")}</h2>
        {groups.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">{t("app.docs.none")}</p>
        ) : (
          <ul className="mt-4 space-y-4 text-sm">
            {groups.map((group) => (
              <li key={group.key}>
                <p className="font-medium">{group.name}</p>
                <ul className="mt-2 divide-y divide-border border-y border-border">
                  {group.documents.map((document) => (
                    <li key={document.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-2">
                      <div className="min-w-0">
                        <span className="block [overflow-wrap:anywhere]">{document.original_name}</span>
                        <span className="text-xs text-muted-foreground">{fileSize(document.size_bytes, language)}</span>
                      </div>
                      <Button asChild variant="outline" size="sm">
                        <a
                          href={documentUrl(application.id, document.id, true)}
                          download={document.original_name}
                          aria-label={`${t("app.download")}: ${document.original_name}`}
                        >
                          <Download aria-hidden="true" />
                          {t("app.download")}
                        </a>
                      </Button>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        )}
      </section>
      <Decide key={application.status} application={application} statusBox={statusBox} onSaved={setSaved} />
    </div>
  )
}
