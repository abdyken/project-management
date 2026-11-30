import { ArrowLeft, ArrowRight } from "lucide-react"
import { type FormEvent, useState } from "react"
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom"
import { isApiError } from "@/api/errors"
import { LanguageSwitcher } from "@/components/layout/LanguageSwitcher"
import { Tesserae } from "@/components/mosaic/Tesserae"
import { signatureSteps } from "@/components/mosaic/pattern"
import { StaffMasthead } from "@/components/staff/StaffMasthead"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useStaffLanguage, useStaffT } from "@/staff/i18n"
import { useStaffLogin, useStaffMe } from "@/staff/session"

const CAMPUS_EDGE = signatureSteps(48, 2, "deep", "field", 2026)

function safeNext(value: string | null) {
  // Only staff paths, so the login cannot redirect to another site.
  return value && value.startsWith("/staff") && !value.startsWith("//") ? value : "/staff"
}

export function StaffLoginPage() {
  const t = useStaffT()
  const language = useStaffLanguage()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const next = safeNext(params.get("next"))
  const me = useStaffMe()
  const loginMutation = useStaffLogin()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")

  if (me.data && !me.isError) return <Navigate to={next} replace />

  const onSubmit = (event: FormEvent) => {
    event.preventDefault()
    loginMutation.mutate(
      { email, password },
      {
        onSuccess: () => navigate(next, { replace: true }),
        onError: () => setPassword(""),
      },
    )
  }

  const error = loginMutation.error
  const invalidCredentials = isApiError(error) && error.code === "INVALID_CREDENTIALS"
  const errorText = !error
    ? null
    : invalidCredentials
      ? t("login.error.credentials")
      : isApiError(error) && error.code === "TOO_MANY_ATTEMPTS"
        ? t("login.error.tooMany")
        : t("login.error.generic")

  return (
    <div lang={language} className="min-h-dvh">
      <StaffMasthead><LanguageSwitcher tone="field" /></StaffMasthead>
      <main id="staff-content" tabIndex={-1} className="mx-auto grid w-full max-w-[84rem] gap-12 px-4 pt-9 pb-16 sm:px-6 sm:pt-14 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:items-start lg:px-8 lg:pt-20">
        <section className="w-full max-w-md">
          <Link to="/" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-primary underline decoration-primary/40 hover:decoration-primary">
            <ArrowLeft aria-hidden="true" className="size-4" />
            {t("staff.backToPortal")}
          </Link>
          <h1 className="mt-4 text-4xl leading-[1.1] sm:text-5xl">{t("login.title")}</h1>
          <p className="mt-4 max-w-[40ch] text-muted-foreground">{t("login.lead")}</p>
          <form onSubmit={onSubmit} className="mt-7 space-y-5 border-t-2 border-ink bg-card p-4 sm:p-6" noValidate>
            <label className="block space-y-2 text-sm font-semibold">
              <span className="block">{t("login.email")}</span>
              <Input
                type="email"
                autoComplete="username"
                autoCapitalize="none"
                required
                value={email}
                aria-invalid={invalidCredentials || undefined}
                aria-describedby={invalidCredentials ? "staff-login-error" : undefined}
                onChange={(event) => setEmail(event.target.value)}
              />
            </label>
            <label className="block space-y-2 text-sm font-semibold">
              <span className="block">{t("login.password")}</span>
              <Input
                type="password"
                autoComplete="current-password"
                required
                value={password}
                aria-invalid={invalidCredentials || undefined}
                aria-describedby={invalidCredentials ? "staff-login-error" : undefined}
                onChange={(event) => setPassword(event.target.value)}
              />
            </label>
            {errorText && (
              <p id="staff-login-error" role="alert" className="text-sm text-destructive">
                {errorText}
              </p>
            )}
            <Button type="submit" className="w-full justify-between" disabled={loginMutation.isPending || !email || !password}>
              {loginMutation.isPending ? t("login.submitting") : t("login.submit")}
              <ArrowRight aria-hidden="true" />
            </Button>
          </form>
        </section>
        <figure className="hidden min-w-0 overflow-hidden lg:block">
          <img
            src="/images/sdu/campus-summer-1280.webp"
            srcSet="/images/sdu/campus-summer-640.webp 640w, /images/sdu/campus-summer-1280.webp 1280w"
            sizes="(min-width: 1344px) 710px, 54vw"
            alt=""
            width={1280}
            height={720}
            className="aspect-[4/3] w-full object-cover"
          />
          <figcaption className="on-field relative bg-field px-6 py-4 font-heading text-2xl">
            <div className="absolute inset-x-0 bottom-full overflow-hidden">
              <Tesserae rows={CAMPUS_EDGE} size={16} still />
            </div>
            {t("login.campus")}
          </figcaption>
        </figure>
      </main>
    </div>
  )
}
