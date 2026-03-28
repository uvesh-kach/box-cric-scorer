"use client"

import { useEffect, useMemo, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { loadCompletedMatches } from "@/lib/storage"
import { getMatchResultSummary } from "@/lib/match-summary"
import { calculateSeriesStanding, getSeriesLeadText } from "@/lib/series"
import { MatchState } from "@/lib/types"

type Tab = "matches" | "stats"

export default function SeriesSummaryPage() {
  const params = useParams()
  const router = useRouter()
  const seriesId = params.seriesId as string
  const [activeTab, setActiveTab] = useState<Tab>("matches")
  const [seriesMatches, setSeriesMatches] = useState<MatchState[]>([])

  useEffect(() => {
    const completedMatches = loadCompletedMatches()
    const matches = completedMatches.filter((m) => m.seriesId === seriesId)
    setSeriesMatches(matches)
  }, [seriesId])

  const standing = useMemo(() => {
    if (seriesMatches.length === 0) {
      return null
    }
    return calculateSeriesStanding(seriesMatches[0], seriesMatches)
  }, [seriesMatches])

  const seriesResult = useMemo(() => {
    if (!standing) return ""

    const { teamA, teamB, teamAWins, teamBWins } = standing

    if (teamAWins > teamBWins) {
      return `${teamA} won the series ${teamAWins}-${teamBWins}`
    }

    if (teamBWins > teamAWins) {
      return `${teamB} won the series ${teamBWins}-${teamAWins}`
    }

    return `Series tied ${teamAWins}-${teamBWins}`
  }, [standing])

  if (seriesMatches.length === 0) {
    return (
      <div className="min-h-screen bg-[radial-gradient(circle_at_top,#fde68a,transparent_26%),linear-gradient(180deg,#fff7ed_0%,#ffffff_45%,#f8fafc_100%)] px-3 py-4">
        <div className="mx-auto max-w-3xl">
          <div className="rounded-2xl border p-4">
            <div className="text-lg font-semibold">No series found</div>
            <p className="mt-2 text-sm text-slate-500">
              No matches found for this series.
            </p>
            <button
              onClick={() => router.push("/dashboard")}
              className="mt-4 rounded-xl border bg-slate-900 px-4 py-2 text-sm font-medium text-white"
            >
              Go to Dashboard
            </button>
          </div>
        </div>
      </div>
    )
  }

  const firstMatch = seriesMatches[0]

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,#fde68a,transparent_26%),linear-gradient(180deg,#fff7ed_0%,#ffffff_45%,#f8fafc_100%)] px-3 py-4 pb-24">
      <div className="mx-auto max-w-3xl space-y-4">
        {/* Series Header */}
        <div className="rounded-[28px] border border-amber-200 bg-white/90 p-4 shadow-sm backdrop-blur">
          <div className="inline-flex items-center gap-2 rounded-full border border-amber-300 bg-amber-100 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.22em] text-amber-900">
            Series Summary
          </div>
          <div className="mt-3 text-lg font-semibold">
            {firstMatch.teamA} vs {firstMatch.teamB}
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900">
            {seriesResult}
          </div>
          <div className="mt-1 text-sm text-slate-500">
            {seriesMatches.length} {seriesMatches.length === 1 ? "match" : "matches"} played
          </div>
        </div>

        {/* Tabs */}
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={() => setActiveTab("matches")}
            className={`rounded-xl px-4 py-3 text-sm font-medium ${
              activeTab === "matches"
                ? "bg-slate-900 text-white"
                : "border bg-white"
            }`}
          >
            Matches
          </button>
          <button
            onClick={() => setActiveTab("stats")}
            className={`rounded-xl px-4 py-3 text-sm font-medium ${
              activeTab === "stats"
                ? "bg-slate-900 text-white"
                : "border bg-white"
            }`}
          >
            Stats
          </button>
        </div>

        {/* Tab Content */}
        {activeTab === "matches" && (
          <MatchesTab matches={seriesMatches} router={router} />
        )}

        {activeTab === "stats" && <StatsTab />}
      </div>

      <div className="fixed inset-x-0 bottom-0 border-t border-slate-200 bg-white/95 px-3 py-3 backdrop-blur">
        <div className="mx-auto max-w-3xl">
          <button
            onClick={() => router.push("/dashboard")}
            className="w-full rounded-xl border bg-slate-900 px-4 py-3 text-sm font-medium text-white"
          >
            Go to Dashboard
          </button>
        </div>
      </div>
    </div>
  )
}

function MatchesTab({
  matches,
  router,
}: {
  matches: MatchState[]
  router: ReturnType<typeof useRouter>
}) {
  return (
    <div className="space-y-3">
      {matches.map((match, index) => {
        const summary = getMatchResultSummary(match)
        return (
          <button
            key={match.id}
            onClick={() => router.push(`/series/${match.seriesId}/match/${match.id}`)}
            className="w-full rounded-2xl border bg-white/90 p-4 text-left shadow-sm backdrop-blur"
          >
            <div className="flex items-center justify-between">
              <div className="text-xs font-medium text-slate-500">
                Match {index + 1}
              </div>
              <div className="text-xs text-slate-400">
                {match.oversPerInnings} overs
              </div>
            </div>
            <div className="mt-2 font-semibold">
              {match.teamA} vs {match.teamB}
            </div>
            <div className="mt-1 text-sm font-medium text-slate-700">
              {summary.headline}
            </div>
            {summary.detail && (
              <div className="mt-1 text-xs text-slate-500">{summary.detail}</div>
            )}
          </button>
        )
      })}
    </div>
  )
}

function StatsTab() {
  return (
    <div className="rounded-2xl border bg-white/90 p-8 text-center shadow-sm backdrop-blur">
      <div className="text-sm text-slate-500">
        Series statistics coming soon...
      </div>
    </div>
  )
}