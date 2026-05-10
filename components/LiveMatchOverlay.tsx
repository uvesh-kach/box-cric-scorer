"use client"

import { useMatchStore } from "@/store/matchStore"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useState, useEffect } from "react"
import { X } from "lucide-react"

export function LiveMatchOverlay() {
  const { match, hydrated, hydrateMatch } = useMatchStore()
  const pathname = usePathname()
  const [isVisible, setIsVisible] = useState(true)

  const [isLeaving, setIsLeaving] = useState(false)

  const handleDismiss = () => {
    setIsLeaving(true)
    setTimeout(() => {
      setIsVisible(false)
    }, 300) // matches overlay-leave duration
  }

  useEffect(() => {
    hydrateMatch()
  }, [hydrateMatch])

  if (!hydrated || !match) return null

  // Hide on the live match page itself
  if (pathname === "/match/live") return null

  // Hide if match is already completed
  if (match.status === "completed") return null
  
  // Hide if user explicitly dismissed it
  if (!isVisible) return null

  return (
    <div className={`fixed top-4 right-4 z-50 flex items-center gap-2 rounded-full border border-emerald-200 bg-white/90 p-2 shadow-lg backdrop-blur ${isLeaving ? 'animate-overlay-leave' : 'animate-overlay-enter'}`}>
      <Link
        href="/match/live"
        className="flex items-center gap-2 rounded-full bg-emerald-50 px-4 py-2 text-sm font-semibold text-emerald-700 transition-colors hover:bg-emerald-100"
      >
        <span className="relative flex h-2.5 w-2.5">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75"></span>
          <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500"></span>
        </span>
        Live Match
      </Link>
      <button
        onClick={handleDismiss}
        className="flex h-8 w-8 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
        aria-label="Hide live match overlay"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  )
}
