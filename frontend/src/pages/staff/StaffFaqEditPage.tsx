import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { type FormEvent, useState } from "react"
import { useNavigate, useParams, useSearchParams } from "react-router-dom"
import { isNotFound } from "@/api/errors"
import { answerInboxGroup, createFaq, type FaqItem, type FaqItemInput, getFaq, setFaqStatus, updateFaq } from "@/api/staff"
import { StaffBackLink } from "@/components/staff/StaffBackLink"
import { StaffListState } from "@/components/staff/StaffListState"
import { StaffPageHeader } from "@/components/staff/StaffPageHeader"
import { StatusBadge } from "@/components/staff/StatusBadge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import { staffErrorKey, useStaffLanguage, useStaffT } from "@/staff/i18n"
import { editorPanelClass } from "@/staff/styles"

type Lang = "en" | "ru" | "kk"
type TextField = "question" | "answer" | "source_link" | "evidence"
type Form = Record<`${TextField}${"" | "_ru" | "_kk"}`, string> &
  Pick<FaqItemInput, "category" | "degrees" | "applicant_types">

const LANGS: Lang[] = ["en", "ru", "kk"]
const DEGREES = ["bachelor", "master", "phd"] as const
const APPLICANTS = ["local", "international"] as const
const textareaClass =
  "w-full border-2 border-input bg-card px-3 py-2 text-base outline-none hover:border-ink focus-visible:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"

function key(field: TextField, lang: Lang) {
  return (lang === "en" ? field : `${field}_${lang}`) as keyof Form & `${TextField}${string}`
}

function toForm(item: Partial<FaqItem>): Form {
  const form = { category: item.category ?? "", degrees: item.degrees ?? [], applicant_types: item.applicant_types ?? [] } as Form
  for (const lang of LANGS) {
    for (const field of ["question", "answer", "source_link", "evidence"] as TextField[]) {
      const name = key(field, lang)
      form[name] = (item[name as keyof FaqItem] as string | null | undefined) ?? ""
    }
  }
  return form
}

function toInput(form: Form): FaqItemInput {
  const nullable = (value: string) => value.trim() || null
  return {
    category: form.category.trim(),
    question: form.question.trim(),
    answer: form.answer.trim(),
    source_link: form.source_link.trim(),
    evidence: nullable(form.evidence),
    question_ru: nullable(form.question_ru),
    answer_ru: nullable(form.answer_ru),
    source_link_ru: nullable(form.source_link_ru),
    evidence_ru: nullable(form.evidence_ru),
    question_kk: nullable(form.question_kk),
    answer_kk: nullable(form.answer_kk),
    source_link_kk: nullable(form.source_link_kk),
    evidence_kk: nullable(form.evidence_kk),
    degrees: form.degrees,
    applicant_types: form.applicant_types,
  }
}

function languageState(form: Form, lang: Lang): "complete" | "empty" | "incomplete" {
  const filled = (["question", "answer", "source_link"] as TextField[]).filter((field) => form[key(field, lang)].trim())
  return filled.length === 3 ? "complete" : filled.length === 0 ? "empty" : "incomplete"
}

export function StaffFaqEditPage() {
  const t = useStaffT()
  const language = useStaffLanguage()
  const { faqId } = useParams()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const isNew = !faqId
  // Set when the item answers a question from the inbox (US22).
  const inboxKey = params.get("inbox")
  const [tab, setTab] = useState<Lang>("en")
  // Unsaved edits; without them the form shows the saved item (or an empty new one).
  const [draft, setDraft] = useState<Form | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const item = useQuery({
    queryKey: ["staff", "faq", "item", faqId],
    queryFn: ({ signal }) => getFaq(faqId!, signal),
    enabled: !isNew,
  })

  const onSaved = (saved: FaqItem) => {
    queryClient.setQueryData(["staff", "faq", "item", saved.faq_id], saved)
    queryClient.invalidateQueries({ queryKey: ["staff", "faq", "list"] })
    setDraft(null)
    setNotice(t("edit.saved"))
  }

  const save = useMutation({
    mutationFn: (input: FaqItemInput) => (isNew ? createFaq(input) : updateFaq(faqId!, input)),
    onSuccess: (saved) => {
      onSaved(saved)
      if (isNew) {
        const query = inboxKey ? `?${new URLSearchParams({ inbox: inboxKey })}` : ""
        navigate(`/staff/faq/${saved.faq_id}${query}`, { replace: true })
      }
    },
  })

  const changeStatus = useMutation({
    mutationFn: async (action: "publish" | "retire" | "unpublish") => {
      // Publishing must never publish an older text than the one on the screen.
      if (dirty && form) await updateFaq(faqId!, toInput(form))
      const saved = await setFaqStatus(faqId!, action)
      if (action !== "publish" || !inboxKey) return { saved, linkError: null, linked: false }
      try {
        await answerInboxGroup(inboxKey, saved.faq_id)
        return { saved, linkError: null, linked: true }
      } catch (linkError) {
        return { saved, linkError: t(staffErrorKey(linkError)), linked: false }
      }
    },
    onSuccess: ({ saved, linkError, linked }) => {
      onSaved(saved)
      if (linked) {
        queryClient.invalidateQueries({ queryKey: ["staff", "inbox"] })
        navigate(`/staff/faq/${saved.faq_id}`, { replace: true })
        setNotice(t("inbox.linked"))
      } else if (linkError) {
        setNotice(t("inbox.linkFailed", { message: linkError }))
      }
    },
  })

  const form = draft ?? (isNew ? toForm({ question: params.get("question") ?? "" }) : item.data ? toForm(item.data) : null)
  const dirty = draft !== null

  if (!isNew && item.isPending) return <StaffListState kind="loading">{t("common.loading")}</StaffListState>
  if (!isNew && item.isError) {
    return (
      <div className="text-sm">
        <StaffBackLink to="/staff/faq">{t("edit.back")}</StaffBackLink>
        <StaffPageHeader title={isNotFound(item.error) ? t("edit.notFound") : t("common.error")} />
      </div>
    )
  }
  if (!form) return null

  const update = (patch: Partial<Form>) => {
    setDraft({ ...form, ...patch })
    setNotice(null)
  }
  const toggle = <V extends string>(list: V[], value: V) => (list.includes(value) ? list.filter((entry) => entry !== value) : [...list, value])

  const incomplete = LANGS.filter((lang) => languageState(form, lang) === "incomplete" && lang !== "en")
  const missing = LANGS.filter((lang) => lang !== "en" && languageState(form, lang) === "empty")
  const englishReady = languageState(form, "en") === "complete" && form.category.trim() !== ""
  const canSave = englishReady && incomplete.length === 0 && !save.isPending && !changeStatus.isPending
  const langName = (lang: Lang) => t(`edit.lang.${lang}`).replace(/\s*\(.*\)$/, "")
  const error = save.error ?? changeStatus.error
  const status = item.data?.status
  const translatedQuestion = language === "kk" ? item.data?.question_kk : language === "ru" ? item.data?.question_ru : null

  const onSubmit = (event: FormEvent) => {
    event.preventDefault()
    if (canSave) save.mutate(toInput(form))
  }

  return (
    <form onSubmit={onSubmit} className="max-w-3xl">
      <StaffBackLink to="/staff/faq">{t("edit.back")}</StaffBackLink>
      <StaffPageHeader
        title={isNew ? t("edit.newTitle") : (
          <span lang={translatedQuestion ? language : "en"}>{translatedQuestion || item.data?.question || faqId}</span>
        )}
        className="[overflow-wrap:anywhere]"
      />
      {item.data && (
        <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm">
          {status && <StatusBadge status={status} />}
          <span className="text-muted-foreground [overflow-wrap:anywhere]">{faqId}</span>
          <span className="text-muted-foreground">
            {item.data.updated_by
              ? t("edit.updatedBy", { date: item.data.last_update, name: item.data.updated_by })
              : t("edit.updatedOn", { date: item.data.last_update })}
          </span>
        </div>
      )}
      {status && <p className="mt-3 text-sm text-muted-foreground">{t(`edit.${status}Note`)}</p>}
      {inboxKey && <p className="mt-4 bg-field-tint p-3 text-sm text-field-deep">{t("inbox.linkTitle")}</p>}

      <section className={editorPanelClass}>
        <h2 className="text-2xl">{t("edit.audience")}</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto_auto]">
          <label className="block space-y-1.5 text-sm">
            <span>{t("edit.category")}</span>
            <Input value={form.category} onChange={(event) => update({ category: event.target.value })} pattern="[a-z][a-z\-]*" required />
            <span className="block text-xs text-muted-foreground">{t("edit.categoryHint")}</span>
          </label>
          <fieldset className="space-y-1.5 text-sm">
            <legend>{t("edit.degrees")}</legend>
            {DEGREES.map((degree) => (
              <label key={degree} className="flex items-center gap-2">
                <input type="checkbox" className="size-4 accent-primary" checked={form.degrees.includes(degree)} onChange={() => update({ degrees: toggle(form.degrees, degree) })} />
                {t(`edit.degree.${degree}`)}
              </label>
            ))}
          </fieldset>
          <fieldset className="space-y-1.5 text-sm">
            <legend>{t("edit.applicantTypes")}</legend>
            {APPLICANTS.map((type) => (
              <label key={type} className="flex items-center gap-2">
                <input
                  type="checkbox"
                  className="size-4 accent-primary"
                  checked={form.applicant_types.includes(type)}
                  onChange={() => update({ applicant_types: toggle(form.applicant_types, type) })}
                />
                {t(`edit.applicant.${type}`)}
              </label>
            ))}
          </fieldset>
        </div>
      </section>

      <div
        role="tablist"
        aria-label={t("edit.langGroup")}
        className="mt-6 flex flex-wrap gap-1 border-b border-border text-sm"
        onKeyDown={(event) => {
          const index = LANGS.indexOf(tab)
          const target =
            event.key === "ArrowRight" ? (index + 1) % LANGS.length
            : event.key === "ArrowLeft" ? (index - 1 + LANGS.length) % LANGS.length
            : event.key === "Home" ? 0
            : event.key === "End" ? LANGS.length - 1
            : -1
          if (target < 0) return
          event.preventDefault()
          const next = LANGS[target]
          setTab(next)
          document.getElementById(`faq-tab-${next}`)?.focus()
        }}
      >
        {LANGS.map((lang) => (
          <button
            key={lang}
            id={`faq-tab-${lang}`}
            type="button"
            role="tab"
            aria-selected={tab === lang}
            aria-controls="faq-tabpanel"
            tabIndex={tab === lang ? 0 : -1}
            onClick={() => setTab(lang)}
            className={cn(
              "min-h-11 flex-1 border-b-2 px-2 py-2 font-semibold sm:flex-none sm:px-4",
              tab === lang ? "border-primary bg-field-tint text-field-deep" : "border-transparent text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            {t(`edit.lang.${lang}`)}
            {languageState(form, lang) === "incomplete" && <span aria-hidden="true" className="ml-1 text-destructive">•</span>}
          </button>
        ))}
      </div>

      <div id="faq-tabpanel" role="tabpanel" aria-labelledby={`faq-tab-${tab}`} className="space-y-4 border border-t-0 border-border bg-card p-4 sm:p-6">
        <label className="block space-y-1.5 text-sm">
          <span>{t("edit.question")}</span>
          <Input value={form[key("question", tab)]} onChange={(event) => update({ [key("question", tab)]: event.target.value })} />
        </label>
        <label className="block space-y-1.5 text-sm">
          <span>{t("edit.answer")}</span>
          <textarea
            rows={6}
            className={textareaClass}
            value={form[key("answer", tab)]}
            onChange={(event) => update({ [key("answer", tab)]: event.target.value })}
          />
        </label>
        <label className="block space-y-1.5 text-sm">
          <span>{t("edit.sourceLink")}</span>
          <Input
            type="url"
            value={form[key("source_link", tab)]}
            onChange={(event) => update({ [key("source_link", tab)]: event.target.value })}
          />
        </label>
        <label className="block space-y-1.5 text-sm">
          <span>{t("edit.evidence")}</span>
          <textarea
            rows={3}
            className={textareaClass}
            value={form[key("evidence", tab)]}
            onChange={(event) => update({ [key("evidence", tab)]: event.target.value })}
          />
        </label>
      </div>

      <div className="mt-4 space-y-1 text-sm">
        {incomplete.map((lang) => (
          <p key={lang} role="alert" className="text-destructive">
            {t("edit.incompleteLanguage", { language: langName(lang) })}
          </p>
        ))}
        {missing.map((lang) => (
          <p key={lang} className="text-muted-foreground">
            {t("edit.missingLanguage", { language: langName(lang) })}
          </p>
        ))}
        {error && (
          <p role="alert" className="text-destructive">
            {t("edit.error", { message: t(staffErrorKey(error)) })}
          </p>
        )}
        {notice && !dirty && <p role="status">{notice}</p>}
      </div>

      <div className="mt-6 flex flex-wrap gap-3 border-t border-border pt-4">
        <Button type="submit" disabled={!canSave || (!isNew && !dirty)}>
          {save.isPending ? t("edit.saving") : isNew ? t("edit.saveDraft") : t("edit.save")}
        </Button>
        {!isNew && status !== "published" && (
          <Button type="button" variant="outline" disabled={!canSave} onClick={() => changeStatus.mutate("publish")}>
            {t("edit.publish")}
          </Button>
        )}
        {!isNew && status === "published" && (
          <Button type="button" variant="outline" disabled={changeStatus.isPending} onClick={() => changeStatus.mutate("unpublish")}>
            {t("edit.unpublish")}
          </Button>
        )}
        {!isNew && status !== "retired" && (
          <Button type="button" variant="outline" disabled={changeStatus.isPending} onClick={() => changeStatus.mutate("retire")}>
            {t("edit.retire")}
          </Button>
        )}
      </div>
    </form>
  )
}
