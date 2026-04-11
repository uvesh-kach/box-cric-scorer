"use client"

import { useEffect, useMemo, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { Target, CircleDot, Zap } from "lucide-react"
import { loadCompletedMatches } from "@/lib/storage"
import { getMatchResultSummary, getInningsRecords } from "@/lib/match-summary"
import { calculateSeriesStanding, getSeriesLeadText } from "@/lib/series"
import { MatchState, Player } from "@/lib/types"
import {
  BALLS_PER_OVER,
  getTotalRunsForBall,
  isLegalDelivery,
  wicketCountsForBowler,
} from "@/lib/match-engine"

type Tab = "matches" | "stats"

export default function SeriesSummaryPage() {
  const params = useParams()
  const router = useRouter()
  const seriesId = params.seriesId as string
  const [activeTab, setActiveTab] = useState<Tab>("matches")
  const [seriesMatches, setSeriesMatches] = useState<MatchState[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const completedMatches = loadCompletedMatches()
    const matches = completedMatches.filter((m) => m.seriesId === seriesId)
    setSeriesMatches(matches)
    setIsLoading(false)
  }, [seriesId])

  const standing = useMemo(() => {
    if (seriesMatches.length === 0) return null
    return calculateSeriesStanding(seriesMatches[0], seriesMatches)
  }, [seriesMatches])

  const seriesResult = useMemo(() => {
    if (!standing) return ""
    const { teamA, teamB, teamAWins, teamBWins } = standing
    if (teamAWins > teamBWins) return `${teamA} won the series ${teamAWins}-${teamBWins}`
    if (teamBWins > teamAWins) return `${teamB} won the series ${teamBWins}-${teamAWins}`
    return `Series tied ${teamAWins}-${teamBWins}`
  }, [standing])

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
  if (seriesMatches.length === 0) {
    return (
      <div className="min-h-screen bg-[radial-gradient(circle_at_top,#fde68a,transparent_26%),linear-gradient(180deg,#fff7ed_0%,#ffffff_45%,#f8fafc_100%)] px-3 py-4">
        <div className="mx-auto max-w-3xl">
          <div className="rounded-2xl border p-4">
            <div className="text-lg font-semibold">No series found</div>
            <p className="mt-2 text-sm text-slate-500">No matches found for this series.</p>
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

        {activeTab === "stats" && <StatsTab matches={seriesMatches} />}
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

function StatsTab({ matches }: { matches: MatchState[] }) {
  const stats = useMemo(() => calculateSeriesStats(matches), [matches])

  return (
    <div className="space-y-6">
      {/* Most Runs */}
      <div className="rounded-2xl border bg-white/90 p-4 shadow-sm backdrop-blur">
        <div className="mb-3 flex items-center gap-2 text-sm font-semibold">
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
              className="grid grid-cols-[minmax(0,1.5fr)_3rem_3rem_4rem] gap-2 rounded-xl border px-3 py-3 text-sm"
            >
              <div className="truncate font-medium">{entry.player.name}</div>
              <div className="text-right font-semibold">{entry.matches}</div>
              <div className="text-right font-semibold">{entry.runs}</div>
              <div className="text-right font-semibold">
                {formatStrikeRate(entry.runs, entry.balls)}
              </div>
            </div>
          ))}
          {stats.mostRuns.length === 0 && (
            <div className="text-sm text-slate-500">No batting data available.</div>
          )}
        </div>
      </div>

      {/* Most Wickets */}
      <div className="rounded-2xl border bg-white/90 p-4 shadow-sm backdrop-blur">
        <div className="mb-3 flex items-center gap-2 text-sm font-semibold">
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
              className="grid grid-cols-[minmax(0,1fr)_3rem_3rem_4rem] gap-2 rounded-xl border px-3 py-3 text-sm"
            >
              <div className="truncate font-medium">{entry.player.name}</div>
              <div className="text-right font-semibold">{formatOvers(entry.balls)}</div>
              <div className="text-right font-semibold">{entry.wickets}</div>
              <div className="text-right font-semibold">
                {formatEconomy(entry.balls, entry.runs)}
              </div>
            </div>
          ))}
          {stats.mostWickets.length === 0 && (
            <div className="text-sm text-slate-500">No bowling data available.</div>
          )}
        </div>
      </div>

      {/* Most 6s */}
      <div className="rounded-2xl border bg-white/90 p-4 shadow-sm backdrop-blur">
        <div className="mb-3 flex items-center gap-2 text-sm font-semibold">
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
              className="grid grid-cols-[minmax(0,1.5fr)_3rem_3rem_3rem] gap-2 rounded-xl border px-3 py-3 text-sm"
            >
              <div className="truncate font-medium">{entry.player.name}</div>
              <div className="text-right font-semibold">{entry.matches}</div>
              <div className="text-right font-semibold">{entry.sixes}</div>
              <div className="text-right font-semibold">{entry.runs}</div>
            </div>
          ))}
          {stats.mostSixes.length === 0 && (
            <div className="text-sm text-slate-500">No sixes data available.</div>
          )}
        </div>
      </div>
    </div>
  )
}

function calculateSeriesStats(matches: MatchState[]) {
  const battingStats = new Map<
    string,
    {
      player: Player
      matches: number
      runs: number
      balls: number
      sixes: number
    }
  >()

  const bowlingStats = new Map<
    string,
    {
      player: Player
      matches: number
      balls: number
      runs: number
      wickets: number
    }
  >()

  const playerMatchCount = new Map<string, number>()

  matches.forEach((match) => {
    const inningsRecords = getInningsRecords(match)
    const matchPlayerIds = new Set<string>()

    inningsRecords.forEach((innings) => {
      innings.events.forEach((event) => {
        // Batting stats
        if (event.facedById) {
          const player = [...match.playersA, ...match.playersB].find(
            (p) => p.id === event.facedById
          )
          if (player) {
            matchPlayerIds.add(player.id)

            if (!battingStats.has(player.id)) {
              battingStats.set(player.id, {
                player,
                matches: 0,
                runs: 0,
                balls: 0,
                sixes: 0,
              })
            }

            const stat = battingStats.get(player.id)!
            stat.runs += event.runs

            if (isLegalDelivery(event)) {
              stat.balls += 1
            }

            if (event.runs === 6) {
              stat.sixes += 1
            }
          }
        }

        // Bowling stats
        if (event.bowledById) {
          const player = [...match.playersA, ...match.playersB].find(
            (p) => p.id === event.bowledById
          )
          if (player) {
            matchPlayerIds.add(player.id)

            if (!bowlingStats.has(player.id)) {
              bowlingStats.set(player.id, {
                player,
                matches: 0,
                balls: 0,
                runs: 0,
                wickets: 0,
              })
            }

            const stat = bowlingStats.get(player.id)!
            stat.runs += getTotalRunsForBall(event, match)

            if (isLegalDelivery(event)) {
              stat.balls += 1
            }

            if (event.isWicket && wicketCountsForBowler(event.wicketType)) {
              stat.wickets += 1
            }
          }
        }
      })
    })

    // Count matches for each player
    matchPlayerIds.forEach((playerId) => {
      playerMatchCount.set(playerId, (playerMatchCount.get(playerId) ?? 0) + 1)
    })
  })

  // Update match counts
  battingStats.forEach((stat) => {
    stat.matches = playerMatchCount.get(stat.player.id) ?? 0
  })

  bowlingStats.forEach((stat) => {
    stat.matches = playerMatchCount.get(stat.player.id) ?? 0
  })

  // Get top 5 for each category
  const mostRuns = Array.from(battingStats.values())
    .sort((a, b) => b.runs - a.runs)
    .slice(0, 5)

  const mostWickets = Array.from(bowlingStats.values())
    .sort((a, b) => {
      if (b.wickets !== a.wickets) {
        return b.wickets - a.wickets
      }
      const econA = a.balls > 0 ? a.runs / a.balls : a.runs
      const econB = b.balls > 0 ? b.runs / b.balls : b.runs
      return econA - econB
    })
    .slice(0, 5)

  const mostSixes = Array.from(battingStats.values())
    .filter((stat) => stat.sixes > 0)
    .sort((a, b) => b.sixes - a.sixes)
    .slice(0, 5)

  return { mostRuns, mostWickets, mostSixes }
}

function formatOvers(balls: number) {
  return `${Math.floor(balls / BALLS_PER_OVER)}.${balls % BALLS_PER_OVER}`
}

function formatEconomy(balls: number, runs: number) {
  if (balls === 0) {
    return "0.00"
  }
  return ((runs * BALLS_PER_OVER) / balls).toFixed(2)
}

function formatStrikeRate(runs: number, balls: number) {
  if (balls === 0) {
    return "0.00"
  }
  return ((runs * 100) / balls).toFixed(2)
}
