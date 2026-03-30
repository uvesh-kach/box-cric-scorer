"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { useMatchStore } from "@/store/matchStore"
import { useCreateMatchStore } from "@/store/createMatchStore"
import { clearMatch, saveCompletedMatch, loadCompletedMatches } from "@/lib/storage"
import MatchSummaryView from "@/components/match-summary-view"

export default function MatchSummaryPage() {
  const router = useRouter()
  const { match, hydrated, hydrateMatch } = useMatchStore()
  const preloadFromMatch = useCreateMatchStore((state) => state.preloadFromMatch)
  useEffect(() => {
    hydrateMatch()
  }, [hydrateMatch])

  if (!hydrated) {
    return <div className="p-4">Loading summary...</div>
  }

  if (!match) {
    return <div className="p-4">No match available</div>
  }

  const handleEndMatch = () => {
    saveCompletedMatch(match)
    clearMatch()
    useMatchStore.setState({ match: null, history: [] })
    router.push("/dashboard")
  }

  const handleEndSeries = () => {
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
              className="rounded-xl border px-4 py-2 text-sm font-medium"
            >
              Back to live match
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
                className="rounded-xl border bg-slate-900 px-4 py-3 text-sm font-medium text-white"
              >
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
