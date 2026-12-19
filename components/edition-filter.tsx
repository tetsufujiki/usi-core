"use client"
import { useEffect, useState } from "react"
export const clean = (s: string) => s.normalize("NFKC").toLowerCase().replace(/\s+/g, "")

export function useFilters(initial: Record<string, string>) {
  const [params, set] = useState(() => new URLSearchParams(initial))
  useEffect(() => {
    set(new URLSearchParams(location.search))
  }, [])
  function change(key: string, value: string) {
    const next = new URLSearchParams(params)
    value ? next.set(key, value) : next.delete(key)
    if (key !== "view") next.delete("page")
    const url = new URL(location.href)
    url.search = next.toString()
    history.replaceState(history.state, "", url)
    set(next)
  }
  return { params, change, q: params.get("q") || "" }
}

export function Search({
  value,
  placeholder,
  onChange,
}: {
  value: string
  placeholder: string
  onChange: (s: string) => void
}) {
  return (
    <label className="search">
      <svg
        aria-hidden="true"
        width="19"
        height="19"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
      >
        <circle cx="10.5" cy="10.5" r="7" />
        <path d="M16 16l5 5" />
      </svg>
      <input
        type="search"
        placeholder={placeholder}
        aria-label={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  )
}
