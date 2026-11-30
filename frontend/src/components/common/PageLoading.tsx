import { translate, useLanguageStore } from "@/i18n"

export function PageLoading() {
  const language = useLanguageStore((state) => state.language)
  return (
    <p role="status" className="mx-auto max-w-5xl px-4 py-12 text-sm text-muted-foreground sm:px-6">
      {translate(language, "page.loading")}
    </p>
  )
}
