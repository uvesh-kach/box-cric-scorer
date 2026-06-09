"use client"

import { useEffect, useMemo, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { Target, CircleDot, Zap, Trophy, Swords, BarChart3, Home, History, ArrowRight } from "lucide-react"
import { loadCompletedMatches } from "@/lib/storage"
import { getMatchResultSummary, getInningsRecords } from "@/lib/match-summary"
import { calculateSeriesStanding } from "@/lib/series"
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
    // eslint-disable-next-line react-hooks/set-state-in-effect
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
          <div className="rounded-2xl border p-4 text-center bg-white/90 shadow-sm backdrop-blur">
            <div className="text-lg font-semibold text-slate-800">No series found</div>
            <p className="mt-2 text-sm text-slate-500">No matches found for this series.</p>
            <button
              onClick={() => router.push("/")}
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 active:scale-[0.98] transition-all"
            >
              <Home className="size-4" />
              <span>Go to Dashboard</span>
            </button>
          </div>
        </div>
      </div>
    )
  }

  const firstMatch = seriesMatches[0]

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,#fde68a,transparent_26%),linear-gradient(180deg,#fff7ed_0%,#ffffff_45%,#f8fafc_100%)] px-3 py-4 pb-28">
      <div className="mx-auto max-w-3xl space-y-4">
        {/* Series Header (Championship Trophy Panel) */}
        <div className="relative overflow-hidden rounded-[28px] border border-slate-800/80 bg-gradient-to-br from-slate-900 via-slate-950 to-indigo-950 px-5 py-6 text-white shadow-lg">
          {/* Decorative Trophy silhouette background */}
          <Trophy className="absolute -right-6 -bottom-4 size-32 text-amber-500/10 rotate-12 pointer-events-none" />
          <div className="absolute -right-8 -top-8 w-36 h-36 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
          
          <div className="relative z-10">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/10 border border-amber-500/35 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-amber-400">
              <Trophy className="size-3 text-amber-400 animate-pulse" />
              Series Summary
            </div>
            
            <h1 className="mt-4 text-xl font-bold tracking-tight text-white flex items-center gap-2">
              <span>{firstMatch.teamA}</span>
              <span className="text-slate-500 text-xs font-normal">vs</span>
              <span>{firstMatch.teamB}</span>
            </h1>
            
            <div className="mt-1 text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-yellow-300 to-amber-100">
              {seriesResult}
            </div>

            {/* {standing && (
              <div className="mt-5 pt-4 border-t border-white/5 space-y-2">
                <div className="flex justify-between items-center text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                  <div className="flex items-center gap-1.5">
                    <span className="h-1.5 w-1.5 rounded-full bg-teal-400" />
                    <span className="truncate max-w-[120px]">{standing.teamA}</span>
                    <span className="text-white ml-0.5">({standing.teamAWins})</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-white mr-0.5">({standing.teamBWins})</span>
                    <span className="truncate max-w-[120px]">{standing.teamB}</span>
                    <span className="h-1.5 w-1.5 rounded-full bg-indigo-400" />
                  </div>
                </div>
                <div className="h-1.5 w-full rounded-full bg-slate-800 flex overflow-hidden">
                  {standing.teamAWins === 0 && standing.teamBWins === 0 ? (
                    <div className="h-full w-full bg-slate-800" />
                  ) : (
                    <>
                      <div 
                        className="h-full bg-teal-400 transition-all duration-500" 
                        style={{ width: `${(standing.teamAWins / (standing.teamAWins + standing.teamBWins)) * 100}%` }} 
                      />
                      <div 
                        className="h-full bg-indigo-400 transition-all duration-500" 
                        style={{ width: `${(standing.teamBWins / (standing.teamAWins + standing.teamBWins)) * 100}%` }} 
                      />
                    </>
                  )}
                </div>
              </div>
            )} */}
          </div>
        </div>

        {/* Tab Controller (Pill Segment selector) */}
        <div className="bg-slate-100/80 p-1 rounded-2xl flex border border-slate-200/50 shadow-inner">
          <button
            onClick={() => setActiveTab("matches")}
            className={`flex-1 flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold transition-all duration-200 ${
              activeTab === "matches"
                ? "bg-white text-slate-900 shadow-md scale-[1.01]"
                : "text-slate-600 hover:text-slate-900 hover:bg-white/40"
            }`}
          >
            <Swords className="size-4" />
            <span>Matches</span>
            <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${activeTab === "matches" ? "bg-slate-900 text-white" : "bg-slate-200 text-slate-700"}`}>
              {seriesMatches.length}
            </span>
          </button>
          <button
            onClick={() => setActiveTab("stats")}
            className={`flex-1 flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold transition-all duration-200 ${
              activeTab === "stats"
                ? "bg-white text-slate-900 shadow-md scale-[1.01]"
                : "text-slate-600 hover:text-slate-900 hover:bg-white/40"
            }`}
          >
            <BarChart3 className="size-4" />
            <span>Stats Leaderboard</span>
          </button>
        </div>

        {/* Tab Content */}
        {activeTab === "matches" && (
          <MatchesTab matches={seriesMatches} router={router} />
        )}

        {activeTab === "stats" && <StatsTab matches={seriesMatches} />}
      </div>

      {/* Floating Footer Navigation Bar */}
      <div className="fixed inset-x-0 bottom-0 border-t border-slate-200 bg-white/95 px-3 py-3.5 backdrop-blur z-20 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)]">
        <div className="mx-auto max-w-3xl grid grid-cols-2 gap-3">
          <button
            onClick={() => router.push("/history")}
            className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 hover:text-slate-900 active:scale-[0.98] transition-all"
          >
            <History className="size-4" />
            <span>View All History</span>
          </button>
          <button
            onClick={() => router.push("/")}
            className="flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white hover:bg-slate-800 active:scale-[0.98] transition-all shadow-sm"
          >
            <Home className="size-4" />
            <span>Go to Dashboard</span>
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
    <div className="space-y-3.5">
      {matches.map((match, index) => {
        const summary = getMatchResultSummary(match)
        const innings = getInningsRecords(match)

        const inningsA = innings.find((i) => i.battingTeam === "A")
        const inningsB = innings.find((i) => i.battingTeam === "B")

        const isAWinner = summary.headline.includes(`${match.teamA} won`)
        const isBWinner = summary.headline.includes(`${match.teamB} won`)

        return (
          <button
            key={match.id}
            onClick={() => router.push(`/series/${match.seriesId}/match/${match.id}`)}
            className="w-full text-left rounded-2xl border border-slate-200 bg-white/90 p-5 shadow-sm hover:shadow-md hover:border-slate-300 active:scale-[0.99] transition-all duration-200 group relative overflow-hidden flex flex-col"
          >
            {/* Header info */}
            <div className="flex justify-between items-center text-xs font-semibold text-slate-500 mb-3">
              <div className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600 uppercase tracking-wide">
                Match {index + 1}
              </div>
              <div className="text-[11px] text-slate-400 flex items-center gap-1">
                <CircleDot className="size-3" />
                {match.oversPerInnings} ov
              </div>
            </div>

            {/* Score details */}
            <div className="space-y-2.5 my-1 flex-1">
              {/* Team A score */}
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <span className={`h-1.5 w-1.5 rounded-full ${isAWinner ? "bg-teal-500" : "bg-transparent"}`} />
                  <span className={`text-sm font-semibold ${isAWinner ? "text-slate-900" : "text-slate-500"}`}>
                    {match.teamA}
                  </span>
                  {isAWinner && (
                    <span className="inline-flex items-center rounded-full bg-teal-50 px-1.5 py-0.5 text-[9px] font-bold text-teal-700 ring-1 ring-inset ring-teal-600/10">
                      Winner
                    </span>
                  )}
                </div>
                <div className="text-right">
                  {inningsA ? (
                    <span className={`text-sm font-bold ${isAWinner ? "text-slate-900" : "text-slate-600"}`}>
                      {inningsA.score}/{inningsA.wickets} <span className="text-xs font-normal text-slate-400 ml-0.5">({inningsA.overs}.{inningsA.balls} ov)</span>
                    </span>
                  ) : (
                    <span className="text-xs text-slate-400">Yet to bat</span>
                  )}
                </div>
              </div>

              {/* Team B score */}
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <span className={`h-1.5 w-1.5 rounded-full ${isBWinner ? "bg-teal-500" : "bg-transparent"}`} />
                  <span className={`text-sm font-semibold ${isBWinner ? "text-slate-900" : "text-slate-500"}`}>
                    {match.teamB}
                  </span>
                  {isBWinner && (
                    <span className="inline-flex items-center rounded-full bg-teal-50 px-1.5 py-0.5 text-[9px] font-bold text-teal-700 ring-1 ring-inset ring-teal-600/10">
                      Winner
                    </span>
                  )}
                </div>
                <div className="text-right">
                  {inningsB ? (
                    <span className={`text-sm font-bold ${isBWinner ? "text-slate-900" : "text-slate-600"}`}>
                      {inningsB.score}/{inningsB.wickets} <span className="text-xs font-normal text-slate-400 ml-0.5">({inningsB.overs}.{inningsB.balls} ov)</span>
                    </span>
                  ) : (
                    <span className="text-xs text-slate-400">Yet to bat</span>
                  )}
                </div>
              </div>
            </div>

            {/* Bottom summary and action */}
            <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
              <div className="text-xs font-medium text-slate-700 bg-slate-50 rounded-lg px-2.5 py-1 flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                <span>{summary.headline} {summary.detail ? `· ${summary.detail}` : ""}</span>
              </div>
              <div className="text-xs font-semibold text-slate-900 flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                <span>Scorecard</span>
                <ArrowRight className="size-3 transition-transform group-hover:translate-x-0.5" />
              </div>
            </div>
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
      <div className="rounded-3xl border border-slate-200/60 bg-white/95 p-5 shadow-sm backdrop-blur">
        <div className="mb-4 flex items-center gap-2 text-sm font-bold text-slate-800">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-100 text-amber-600">
            <Target className="size-4" />
          </div>
          <span>Most Runs</span>
        </div>
        <div className="space-y-2">
          {stats.mostRuns.length > 0 && (
            <div className="grid grid-cols-[minmax(0,1.5fr)_3rem_3rem_4rem] gap-2 rounded-xl bg-slate-50 px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-slate-500">
              <div>Batter</div>
              <div className="text-right">M</div>
              <div className="text-right">R</div>
              <div className="text-right">SR</div>
            </div>
          )}
          {stats.mostRuns.map((entry) => (
            <div
              key={entry.player.id}
              className="grid grid-cols-[minmax(0,1.5fr)_3rem_3rem_4rem] gap-2 rounded-xl border border-slate-100 px-3 py-3 text-sm items-center hover:bg-slate-50/50 transition-colors"
            >
              <div className="truncate font-semibold text-slate-800">
                {entry.player.name}
              </div>
              <div className="text-right font-medium text-slate-600">{entry.matches}</div>
              <div className="text-right font-bold text-slate-955">{entry.runs}</div>
              <div className="text-right font-medium text-slate-500">
                {formatStrikeRate(entry.runs, entry.balls)}
              </div>
            </div>
          ))}
          {stats.mostRuns.length === 0 && (
            <div className="text-sm text-slate-500 py-2">No batting data available.</div>
          )}
        </div>
      </div>

      {/* Most Wickets */}
      <div className="rounded-3xl border border-slate-200/60 bg-white/95 p-5 shadow-sm backdrop-blur">
        <div className="mb-4 flex items-center gap-2 text-sm font-bold text-slate-800">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-100 text-blue-600">
            <CircleDot className="size-4" />
          </div>
          <span>Most Wickets</span>
        </div>
        <div className="space-y-2">
          {stats.mostWickets.length > 0 && (
            <div className="grid grid-cols-[minmax(0,1.5fr)_3rem_3rem_4rem] gap-2 rounded-xl bg-slate-50 px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-slate-500">
              <div>Bowler</div>
              <div className="text-right">O</div>
              <div className="text-right">W</div>
              <div className="text-right">Econ</div>
            </div>
          )}
          {stats.mostWickets.map((entry) => (
            <div
              key={entry.player.id}
              className="grid grid-cols-[minmax(0,1.5fr)_3rem_3rem_4rem] gap-2 rounded-xl border border-slate-100 px-3 py-3 text-sm items-center hover:bg-slate-50/50 transition-colors"
            >
              <div className="truncate font-semibold text-slate-800">
                {entry.player.name}
              </div>
              <div className="text-right font-medium text-slate-600">{formatOvers(entry.balls)}</div>
              <div className="text-right font-bold text-slate-955">{entry.wickets}</div>
              <div className="text-right font-medium text-slate-500">
                {formatEconomy(entry.balls, entry.runs)}
              </div>
            </div>
          ))}
          {stats.mostWickets.length === 0 && (
            <div className="text-sm text-slate-500 py-2">No bowling data available.</div>
          )}
        </div>
      </div>

      {/* Most 6s */}
      <div className="rounded-3xl border border-slate-200/60 bg-white/95 p-5 shadow-sm backdrop-blur">
        <div className="mb-4 flex items-center gap-2 text-sm font-bold text-slate-800">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-100 text-emerald-600">
            <Zap className="size-4" />
          </div>
          <span>Most Sixes</span>
        </div>
        <div className="space-y-2">
          {stats.mostSixes.length > 0 && (
            <div className="grid grid-cols-[minmax(0,1.5fr)_3rem_3rem_3rem] gap-2 rounded-xl bg-slate-50 px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-slate-500">
              <div>Player</div>
              <div className="text-right">M</div>
              <div className="text-right">6s</div>
              <div className="text-right">R</div>
            </div>
          )}
          {stats.mostSixes.map((entry) => (
            <div
              key={entry.player.id}
              className="grid grid-cols-[minmax(0,1.5fr)_3rem_3rem_3rem] gap-2 rounded-xl border border-slate-100 px-3 py-3 text-sm items-center hover:bg-slate-50/50 transition-colors"
            >
              <div className="truncate font-semibold text-slate-800">
                {entry.player.name}
              </div>
              <div className="text-right font-medium text-slate-600">{entry.matches}</div>
              <div className="text-right font-bold text-slate-955">{entry.sixes}</div>
              <div className="text-right font-medium text-slate-600">{entry.runs}</div>
            </div>
          ))}
          {stats.mostSixes.length === 0 && (
            <div className="text-sm text-slate-500 py-2">No sixes data available.</div>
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
      teamName: string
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
      teamName: string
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
              const isTeamA = match.playersA.some((p) => p.id === player.id)
              const teamName = isTeamA ? match.teamA : match.teamB
              battingStats.set(player.id, {
                player,
                teamName,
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
              const isTeamA = match.playersA.some((p) => p.id === player.id)
              const teamName = isTeamA ? match.teamA : match.teamB
              bowlingStats.set(player.id, {
                player,
                teamName,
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
