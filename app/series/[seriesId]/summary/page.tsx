"use client"

import { useEffect, useMemo, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { Target, CircleDot, Zap } from "lucide-react"

import { BALLS_PER_OVER } from "@/lib/match-engine"

type Tab = "matches" | "stats"

type MatchSummaryData = {
  id: string
  teamA: string
  teamB: string
  teamAScore?: string
  teamBScore?: string
  headline?: string
  oversPerInnings: number
  resultText: string
  createdAt: string
}

type PlayerStats = {
  player: { id: string; name: string }
  matches: number
  runs: number
  balls: number
  sixes?: number
  wickets?: number
}

type SeriesAPIResponse = {
  matches: MatchSummaryData[]
  stats: {
    mostRuns: PlayerStats[]
    mostWickets: PlayerStats[]
    mostSixes: PlayerStats[]
  }
}

export default function SeriesSummaryPage() {
  const params = useParams()
  const router = useRouter()
  const seriesId = params.seriesId as string
  const [activeTab, setActiveTab] = useState<Tab>("matches")
  
  const [seriesData, setSeriesData] = useState<SeriesAPIResponse | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    fetch(`/api/series/${seriesId}`)
      .then(res => res.json())
      .then(data => {
        setSeriesData(data)
        setIsLoading(false)
      })
      .catch(err => {
        console.error(err)
        setIsLoading(false)
      })
  }, [seriesId])

  const seriesResult = useMemo(() => {
    if (!seriesData || seriesData.matches.length === 0) return ""
    const firstMatch = seriesData.matches[0]
    
    let teamAWins = 0
    let teamBWins = 0
    seriesData.matches.forEach(m => {
       if (m.resultText.includes(`${m.teamA} won`)) teamAWins++
       if (m.resultText.includes(`${m.teamB} won`)) teamBWins++
    })

    if (teamAWins > teamBWins) return `${firstMatch.teamA} won the series ${teamAWins}-${teamBWins}`
    if (teamBWins > teamAWins) return `${firstMatch.teamB} won the series ${teamBWins}-${teamAWins}`
    return `Series tied ${teamAWins}-${teamBWins}`
  }, [seriesData])

  // ── Loading skeleton ───────────────────────────────────────────────────────
  if (isLoading) {
    return (
      <div className="min-h-screen bg-[radial-gradient(circle_at_top,#fde68a,transparent_26%),linear-gradient(180deg,#fff7ed_0%,#ffffff_45%,#f8fafc_100%)] px-3 py-4">
        <div className="mx-auto max-w-3xl space-y-4">
          {/* Header skeleton */}
          <div className="rounded-[28px] border border-amber-200 bg-white/90 p-4 shadow-sm backdrop-blur animate-pulse">
            <div className="h-5 w-32 rounded-full bg-amber-100" />
            <div className="mt-3 h-5 w-48 rounded-lg bg-slate-100" />
            <div className="mt-2 h-7 w-64 rounded-lg bg-slate-200" />
            <div className="mt-2 h-4 w-24 rounded-lg bg-slate-100" />
          </div>
          {/* Tab skeleton */}
          <div className="grid grid-cols-2 gap-2">
            <div className="h-11 rounded-xl bg-slate-200 animate-pulse" />
            <div className="h-11 rounded-xl bg-white border animate-pulse" />
          </div>
          {/* Card skeletons */}
          {[1, 2].map((i) => (
            <div key={i} className="rounded-2xl border bg-white/90 p-4 shadow-sm animate-pulse">
              <div className="flex items-center justify-between mb-3">
                <div className="h-4 w-16 rounded-lg bg-slate-100" />
                <div className="h-4 w-12 rounded-lg bg-slate-100" />
              </div>
              <div className="h-5 w-40 rounded-lg bg-slate-200" />
              <div className="mt-1 h-4 w-32 rounded-lg bg-slate-100" />
            </div>
          ))}
        </div>
      </div>
    )
  }

  // ── Empty state (data loaded but genuinely not found) ──────────────────────
  if (!seriesData || seriesData.matches.length === 0) {
    return (
      <div className="min-h-screen bg-[radial-gradient(circle_at_top,#fde68a,transparent_26%),linear-gradient(180deg,#fff7ed_0%,#ffffff_45%,#f8fafc_100%)] px-3 py-4">
        <div className="mx-auto max-w-3xl">
          <div className="rounded-[28px] border border-amber-200 bg-white p-4 shadow-sm">
            <div className="text-lg font-semibold">No series found</div>
            <p className="mt-2 text-sm text-slate-500">No matches found for this series or they are not synced.</p>
            <button
              onClick={() => router.push("/")}
              className="mt-4 rounded-xl border bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
            >
              Go to Dashboard
            </button>
          </div>
        </div>
      </div>
    )
  }

  const firstMatch = seriesData.matches[0]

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
        </div>

        {/* Tabs */}
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={() => setActiveTab("matches")}
            className={`rounded-xl px-4 py-3 text-sm font-medium transition ${
              activeTab === "matches"
                ? "bg-slate-900 text-white"
                : "border bg-white"
            }`}
          >
            Matches
          </button>
          <button
            onClick={() => setActiveTab("stats")}
            className={`rounded-xl px-4 py-3 text-sm font-medium transition ${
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
          <MatchesTab matches={seriesData.matches} router={router} seriesId={seriesId} />
        )}

        {activeTab === "stats" && <StatsTab stats={seriesData.stats} />}
      </div>

      <div className="fixed inset-x-0 bottom-0 border-t border-slate-200 bg-white/95 px-3 py-3 backdrop-blur">
        <div className="mx-auto max-w-3xl">
          <button
            onClick={() => router.push("/")}
            className="w-full rounded-2xl border bg-slate-900 px-4 py-3 font-semibold text-white hover:bg-slate-800 transition"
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
  seriesId
}: {
  matches: MatchSummaryData[]
  router: ReturnType<typeof useRouter>
  seriesId: string
}) {
  return (
    <div className="space-y-3">
      {matches.map((match, index) => {
        // Fallback for older matches without teamAScore / headline
        const headline = match.headline || (match.resultText.includes("-") ? match.resultText.split("-")[0].trim() : match.resultText)
        return (
          <button
            key={match.id}
            onClick={() => router.push(`/history/${match.id}`)}
            className="w-full rounded-[24px] border border-slate-200 bg-white/90 p-4 shadow-sm backdrop-blur transition hover:shadow-md block"
          >
            <div className="flex items-center justify-between mb-4">
              <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">
                Match {index + 1}
              </div>
              <div className="text-[10px] font-medium text-slate-400">
                {match.oversPerInnings} overs
              </div>
            </div>

            <div className="grid grid-cols-3 items-center gap-2">
              <div className="text-left">
                <div className="truncate text-[13px] font-semibold text-slate-900">{match.teamA}</div>
                <div className="mt-0.5 text-sm font-bold text-slate-700">{match.teamAScore || "-"}</div>
              </div>
              <div className="text-center">
                <div className="px-1 text-[11px] leading-tight font-medium text-amber-700 max-w-[full] line-clamp-2">
                  {headline}
                </div>
              </div>
              <div className="text-right">
                <div className="truncate text-[13px] font-semibold text-slate-900">{match.teamB}</div>
                <div className="mt-0.5 text-sm font-bold text-slate-700">{match.teamBScore || "-"}</div>
              </div>
            </div>
          </button>
        )
      })}
    </div>
  )
}

function StatsTab({ stats }: { stats: SeriesAPIResponse["stats"] }) {
  return (
    <div className="space-y-4">
      {/* Most Runs */}
      <div className="rounded-[24px] border border-slate-200 bg-white/90 p-4 shadow-sm backdrop-blur">
        <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-900">
          <Target className="size-4 text-amber-600" />
          Most Runs
        </div>
        <div className="space-y-2">
          {stats.mostRuns.length > 0 && (
            <div className="grid grid-cols-[minmax(0,1.5fr)_3rem_3rem_4rem] gap-2 rounded-xl bg-slate-50 px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">
              <div>Batter</div>
              <div className="text-right">M</div>
              <div className="text-right">R</div>
              <div className="text-right">SR</div>
            </div>
          )}
          {stats.mostRuns.map((entry) => (
            <div
              key={entry.player.id}
              className="grid grid-cols-[minmax(0,1.5fr)_3rem_3rem_4rem] gap-2 rounded-xl border border-slate-100 px-3 py-3 text-sm transition hover:bg-slate-50"
            >
              <div className="truncate font-medium text-slate-900">{entry.player.name}</div>
              <div className="text-right font-medium text-slate-600">{entry.matches}</div>
              <div className="text-right font-semibold text-slate-900">{entry.runs}</div>
              <div className="text-right font-medium text-slate-600">
                {formatStrikeRate(entry.runs, entry.balls)}
              </div>
            </div>
          ))}
          {stats.mostRuns.length === 0 && (
            <div className="py-2 text-sm text-slate-500">No batting data available.</div>
          )}
        </div>
      </div>

      {/* Most Wickets */}
      <div className="rounded-[24px] border border-slate-200 bg-white/90 p-4 shadow-sm backdrop-blur">
        <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-900">
          <CircleDot className="size-4 text-blue-600" />
          Most Wickets
        </div>
        <div className="space-y-2">
          {stats.mostWickets.length > 0 && (
            <div className="grid grid-cols-[minmax(0,1fr)_3rem_3rem_4rem] gap-2 rounded-xl bg-slate-50 px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">
              <div>Bowler</div>
              <div className="text-right">O</div>
              <div className="text-right">W</div>
              <div className="text-right">Econ</div>
            </div>
          )}
          {stats.mostWickets.map((entry) => (
            <div
              key={entry.player.id}
              className="grid grid-cols-[minmax(0,1fr)_3rem_3rem_4rem] gap-2 rounded-xl border border-slate-100 px-3 py-3 text-sm transition hover:bg-slate-50"
            >
              <div className="truncate font-medium text-slate-900">{entry.player.name}</div>
              <div className="text-right font-medium text-slate-600">{formatOvers(entry.balls)}</div>
              <div className="text-right font-semibold text-slate-900">{entry.wickets}</div>
              <div className="text-right font-medium text-slate-600">
                {formatEconomy(entry.balls, entry.runs)}
              </div>
            </div>
          ))}
          {stats.mostWickets.length === 0 && (
            <div className="py-2 text-sm text-slate-500">No bowling data available.</div>
          )}
        </div>
      </div>

      {/* Most 6s */}
      <div className="rounded-[24px] border border-slate-200 bg-white/90 p-4 shadow-sm backdrop-blur">
        <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-900">
          <Zap className="size-4 text-green-600" />
          Most 6s
        </div>
        <div className="space-y-2">
          {stats.mostSixes.length > 0 && (
            <div className="grid grid-cols-[minmax(0,1.5fr)_3rem_3rem_3rem] gap-2 rounded-xl bg-slate-50 px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">
              <div>Player</div>
              <div className="text-right">M</div>
              <div className="text-right">6s</div>
              <div className="text-right">R</div>
            </div>
          )}
          {stats.mostSixes.map((entry) => (
            <div
              key={entry.player.id}
              className="grid grid-cols-[minmax(0,1.5fr)_3rem_3rem_3rem] gap-2 rounded-xl border border-slate-100 px-3 py-3 text-sm transition hover:bg-slate-50"
            >
              <div className="truncate font-medium text-slate-900">{entry.player.name}</div>
              <div className="text-right font-medium text-slate-600">{entry.matches}</div>
              <div className="text-right font-semibold text-slate-900">{entry.sixes}</div>
              <div className="text-right font-medium text-slate-600">{entry.runs}</div>
            </div>
          ))}
          {stats.mostSixes.length === 0 && (
            <div className="py-2 text-sm text-slate-500">No sixes data available.</div>
          )}
        </div>
      </div>
    </div>
  )
}

function formatOvers(balls: number) {
  return `${Math.floor(balls / BALLS_PER_OVER)}.${balls % BALLS_PER_OVER}`
}

function formatEconomy(balls: number, runs: number) {
  if (balls === 0) return "0.00"
  return ((runs * BALLS_PER_OVER) / balls).toFixed(2)
}

function formatStrikeRate(runs: number, balls: number) {
  if (balls === 0) return "0.00"
  return ((runs * 100) / balls).toFixed(2)
}
