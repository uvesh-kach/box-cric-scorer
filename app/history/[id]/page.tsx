"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useParams, useRouter } from "next/navigation"
import MatchSummaryView from "@/components/match-summary-view"
import type { HistoryMatchDetail } from "@/lib/history"

export default function HistoryMatchDetailPage() {
  const params = useParams() as { id?: string }
  const router = useRouter()
  const [match, setMatch] = useState<HistoryMatchDetail | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!params.id) {
      setIsLoading(false)
      setError("Match ID missing.")
      return
    }

    const controller = new AbortController()

    async function loadMatch() {
      try {
        setIsLoading(true)
        setError(null)

        const response = await fetch(`/api/history/${params.id}`, {
          cache: "no-store",
          signal: controller.signal,
        })

        if (!response.ok) {
          throw new Error("Unable to load match details")
        }

        const data: HistoryMatchDetail = await response.json()
        setMatch(data)
      } catch (fetchError) {
        if (controller.signal.aborted) {
          return
        }

        console.error("History match detail fetch error:", fetchError)
        setError("Could not load this match from the database.")
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false)
        }
      }
    }

    loadMatch()

    return () => controller.abort()
  }, [params.id])

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[radial-gradient(circle_at_top,#fde68a,transparent_26%),linear-gradient(180deg,#fff7ed_0%,#ffffff_45%,#f8fafc_100%)] px-3 py-4">
        <div className="mx-auto max-w-3xl space-y-4">
          <div className="h-40 animate-pulse rounded-[28px] border border-amber-200 bg-white/90 shadow-sm" />
          <div className="grid grid-cols-2 gap-2">
            <div className="h-14 animate-pulse rounded-xl bg-white/90" />
            <div className="h-14 animate-pulse rounded-xl bg-white/90" />
          </div>
          <div className="h-72 animate-pulse rounded-[28px] border bg-white/90 shadow-sm" />
        </div>
      </div>
    )
  }

  if (error || !match) {
    return (
      <div className="min-h-screen bg-[radial-gradient(circle_at_top,#fde68a,transparent_26%),linear-gradient(180deg,#fff7ed_0%,#ffffff_45%,#f8fafc_100%)] px-3 py-4">
        <div className="mx-auto max-w-3xl">
          <div className="rounded-[28px] border border-rose-200 bg-white/90 p-4 shadow-sm backdrop-blur">
            <div className="text-lg font-semibold text-slate-900">Match not available</div>
            <p className="mt-2 text-sm text-slate-500">{error ?? "No match found."}</p>
            <button
              onClick={() => router.push("/history")}
              className="mt-4 rounded-xl border bg-slate-900 px-4 py-2 text-sm font-medium text-white"
            >
              Back to history
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="p-4">
      <MatchSummaryView
        historyMatch={match}
        headerAction={
          <Link href="/history" className="rounded-lg border px-3 py-2 text-sm">
            Back to history
          </Link>
        }
      />
    </div>
  )
}
