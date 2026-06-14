"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Trophy } from "lucide-react"
import { useMatchStore } from "@/store/matchStore"
import { useCreateMatchStore } from "@/store/createMatchStore"
import { clearMatch, saveCompletedMatch, loadCompletedMatches } from "@/lib/storage"
import MatchSummaryView from "@/components/match-summary-view"

export default function MatchSummaryPage() {
  const router = useRouter()
  const [isFinishing, setIsFinishing] = useState(false)
  const { match, hydrated, hydrateMatch } = useMatchStore()
  const preloadFromMatch = useCreateMatchStore((state) => state.preloadFromMatch)
  useEffect(() => {
    hydrateMatch()
  }, [hydrateMatch])

  if (isFinishing) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[radial-gradient(circle_at_top,#fde68a,transparent_26%),linear-gradient(180deg,#fff7ed_0%,#ffffff_45%,#f8fafc_100%)] p-4">
        <div className="animate-pulse text-sm font-medium text-slate-500">Finishing...</div>
      </div>
    )
  }

  if (!hydrated) {
    return <div className="p-4">Loading summary...</div>
  }

  if (!match) {
    return <div className="p-4">No match available</div>
  }

  const handleEndMatch = () => {
    setIsFinishing(true)
    saveCompletedMatch(match)
    clearMatch()
    useMatchStore.setState({ match: null, history: [] })
    router.push("/")
  }

  const handleEndSeries = () => {
    setIsFinishing(true)
    saveCompletedMatch(match)
    clearMatch()
    useMatchStore.setState({ match: null, history: [] })
    router.push(`/series/${match.seriesId}/summary`)
  }

  // Check if this is part of a series (more than 1 match with same seriesId)
  const isSeriesMatch = () => {
    const completedMatches = loadCompletedMatches()
    const seriesMatches = completedMatches.filter(m => m.seriesId === match.seriesId)
    return seriesMatches.length >= 1 // At least one previous match exists
  }

  const handleRematch = () => {
    saveCompletedMatch(match)
    preloadFromMatch(match)
    router.push("/match/rematch")
  }

  return (
    <div className="p-3">
      <MatchSummaryView
        match={match}
        headerAction={
          match.status !== "completed" && (
            <div className="mt-1 inline-flex items-center gap-2 text-xs animate-pulse uppercase tracking-[0.18em] text-emerald-600">
              <span className="h-2 w-2 rounded-full bg-emerald-500 "></span>
              Live
            </div>
          )
        }
        bannerActions={
          match.status !== "completed" ? (
            <button
              onClick={() => router.push("/match/live")}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 active:scale-[0.98] transition-all"
            >
              <span className="h-2 w-2 rounded-full bg-white animate-pulse" />
              Back to live match
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" />
              </svg>
            </button>
          ) : undefined
        }
        footerActions={
          <>
            {match.status === "completed" && (
              <button
                onClick={handleRematch}
                className="rounded-xl border px-4 py-3 text-sm font-medium"
              >
                Rematch
              </button>
            )}
            {match.status === "completed" && isSeriesMatch() ? (
              <button
                onClick={handleEndSeries}
                className="flex items-center justify-center gap-2 rounded-xl border bg-slate-900 px-4 py-3 text-sm font-medium text-white shadow-sm hover:bg-slate-800 active:scale-[0.98] transition-all"
              >
                <Trophy className="size-4 text-amber-400" />
                End Series
              </button>
            ) : match.status === "completed" ? (
              <button
                onClick={handleEndMatch}
                className="rounded-xl border bg-slate-900 px-4 py-3 text-sm font-medium text-white"
              >
                End match
              </button>
            ) : null}
          </>
        }
      />
    </div>
  )
}
