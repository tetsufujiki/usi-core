"use client"
import { useEffect } from "react"
import { startPrism } from "./prism-motion"

export function PrismStart() {
  useEffect(() => {
    const home = document.getElementById("journey")
    if (!home || home.dataset.active) return
    home.dataset.active = "true"
    startPrism()
  }, [])
  return null
}
