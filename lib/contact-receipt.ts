type Analytics = {
  __usiAnalyticsAllowed?: () => boolean
  __usiTrack?: (name: string, params: Record<string, string>) => void
}

// Called only by the submit handler. Analytics must never change the form outcome.
export function confirmContact(response: Response, result: { ok?: boolean } | null): boolean {
  if (!response.ok || result?.ok !== true) return false
  try {
    const analytics = window as Window & Analytics
    if (analytics.__usiAnalyticsAllowed?.()) {
      analytics.__usiTrack?.("contact_accepted", {
        source_site: "core",
        page_location: "https://united-studio.com/contact",
        page_referrer: "",
      })
    }
  } catch {
    // The mail service already accepted the inquiry.
  }
  return true
}
