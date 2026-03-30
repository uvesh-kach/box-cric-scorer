"use client"

import { useEffect, useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import { Trophy } from "lucide-react"
import { useMatchStore } from "@/store/matchStore"
import { useCreateMatchStore } from "@/store/createMatchStore"
import { clearMatch, saveCompletedMatch, loadCompletedMatches } from "@/lib/storage"
import {
  getInningsRecords,
  getInningsScorecard,
  getMatchResultSummary,
  calculatePlayerOfTheMatch,
} from "@/lib/match-summary"
import { InningsRecord } from "@/lib/types"

export default function MatchSummaryPage() {
  const router = useRouter()
  const { match, hydrated, hydrateMatch } = useMatchStore()
  const preloadFromMatch = useCreateMatchStore((state) => state.preloadFromMatch)
  const [activeInnings, setActiveInnings] = useState<1 | 2 | null>(null)

  useEffect(() => {
    hydrateMatch()
  }, [hydrateMatch])

  const inningsRecords = useMemo(() => {
    if (!match) {
      return []
    }

    return getInningsRecords(match)
  }, [match])

  if (!hydrated) {
    return <div className="p-4">Loading summary...</div>
  }

  if (!match) {
    return <div className="p-4">No match available</div>
  }

  const summary = getMatchResultSummary(match)
  const ptm = match.status === "completed" ? calculatePlayerOfTheMatch(match) : null

  const resolvedActiveInnings =
    activeInnings ?? inningsRecords[inningsRecords.length - 1]?.inningsNumber ?? 1
  const selectedInnings =
    inningsRecords.find((entry) => entry.inningsNumber === resolvedActiveInnings) ??
    inningsRecords[0]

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
    <div className="space-y-4 p-3">
      <div className="rounded-2xl border p-4">
        <div className="flex items-center gap-3">
          <div className="text-lg font-semibold">
            {match.teamA} vs {match.teamB}
          </div>
          {match.status !== "completed" && (
            <div className="mt-1 inline-flex items-center gap-2 text-xs animate-pulse uppercase tracking-[0.18em] text-emerald-600">
              <span className="h-2 w-2 rounded-full bg-emerald-500 "></span>
              Live
            </div>
          )}
        </div>

        <div className="mt-2 text-2xl font-bold">{summary.headline}</div>
        {summary.detail && (
          <div className="mt-1 text-sm text-slate-500">{summary.detail}</div>
        )}

        {ptm && (
          <div className="mt-4 flex items-center justify-between rounded-xl border border-amber-200 bg-amber-50 p-4">
            <div>
              <div className="mb-1 flex items-center gap-1 text-[11px] font-bold uppercase tracking-[0.18em] text-amber-600">
                <Trophy className="h-3.5 w-3.5" /> Player of the Match
              </div>
              <div className="text-lg font-bold text-amber-900">{ptm.player.name}</div>
              <div className="mt-0.5 text-xs font-medium text-amber-700/80">
                {ptm.points} pts ({ptm.runs} Runs, {ptm.wickets} Wickets, {ptm.catches} Fielding)
              </div>
            </div>
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-amber-200/50 text-amber-700 shadow-sm border border-amber-100">
              <Trophy className="h-6 w-6" />
            </div>
          </div>
        )}

        <div className="mt-3 flex gap-2">
          {match.status !== "completed" && (
            <button
              onClick={() => router.push("/match/live")}
              className="rounded-xl border px-4 py-2 text-sm font-medium"
            >
              Back to live match
            </button>
          )}
        </div>
      </div>

      <div className="">
        <div className="grid grid-cols-2 gap-2">
          {inningsRecords.map((innings) => (
            <button
              key={innings.inningsNumber}
              onClick={() => setActiveInnings(innings.inningsNumber)}
              className={`rounded-xl px-3 py-3 text-left text-sm font-medium flex justify-between align-middle ${resolvedActiveInnings === innings.inningsNumber
                  ? "bg-slate-900 text-white"
                  : "border"
                }`}
            >
              <div>{getInningsLabel(match, innings)}</div>
              <div
                className={`${resolvedActiveInnings === innings.inningsNumber
                    ? "text-slate-200"
                    : "text-slate-500"
                  }`}
              >
                {innings.score}/{innings.wickets} ({innings.overs}.{innings.balls})
              </div>
            </button>
          ))}
        </div>
      </div>

      {selectedInnings && (
        <InningsScorecard match={match} innings={selectedInnings} />
      )}

      <div
        className={`grid gap-2 ${match.status === "completed" ? "grid-cols-2" : "grid-cols-1"
          }`}
      >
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
        ) : (
          <button
            onClick={handleEndMatch}
            className="rounded-xl border bg-slate-900 px-4 py-3 text-sm font-medium text-white"
          >
            End match
          </button>
        )}
      </div>
    </div>
  )
}

function InningsScorecard({
  match,
  innings,
}: {
  match: NonNullable<ReturnType<typeof useMatchStore.getState>["match"]>
  innings: InningsRecord
}) {
  const scorecard = getInningsScorecard(match, innings)
  const bowlingTeamName = innings.battingTeam === "A" ? match.teamB : match.teamA

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border p-4">
        <div className="mb-3 text-sm font-semibold">Batting</div>
        <div className="space-y-2">
          {scorecard.batting.length > 0 && (
            <div className="grid grid-cols-[minmax(0,1.5fr)_4.5rem_4.5rem_4rem] gap-2 rounded-xl bg-slate-50 px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">
              <div>Batter</div>
              <div className="text-right">R</div>
              <div className="text-right">4s/6s</div>
              <div className="text-right">SR</div>
            </div>
          )}
          {scorecard.batting.map((entry) => (
            <div
              key={entry.player.id}
              className="grid grid-cols-[minmax(0,1.5fr)_4.5rem_4.5rem_4rem] gap-2 rounded-xl border px-3 py-3 text-sm"
            >
              <div className="min-w-0">
                <div className="truncate font-medium">{entry.player.name}</div>
                <div className="text-xs text-slate-500">{entry.dismissal}</div>
              </div>
              <div className="text-right font-semibold">
                {entry.runs}({entry.balls})
              </div>
              <div className="text-right font-semibold">
                {entry.fours}/{entry.sixes}
              </div>
              <div className="text-right font-semibold">{formatStrikeRate(entry.runs, entry.balls)}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border p-4">
        <div className="mb-3 text-sm font-semibold">Bowling - {bowlingTeamName}</div>
        <div className="space-y-2">
          {scorecard.bowling.length > 0 && (
            <div className="grid grid-cols-[minmax(0,1fr)_3rem_3rem_3rem_4rem] gap-2 rounded-xl bg-slate-50 px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">
              <div>Bowler</div>
              <div className="text-right">O</div>
              <div className="text-right">R</div>
              <div className="text-right">W</div>
              <div className="text-right">Econ</div>
            </div>
          )}
          {scorecard.bowling.map((entry) => (
            <div
              key={entry.player.id}
              className="grid grid-cols-[minmax(0,1fr)_3rem_3rem_3rem_4rem] gap-2 rounded-xl border px-3 py-3 text-sm"
            >
              <div className="truncate font-medium">{entry.player.name}</div>
              <div className="text-right font-semibold">{formatOvers(entry.balls)}</div>
              <div className="text-right font-semibold">{entry.runs}</div>
              <div className="text-right font-semibold">{entry.wickets}</div>
              <div className="text-right font-semibold">{formatEconomy(entry.balls, entry.runs)}</div>
            </div>
          ))}
          {scorecard.bowling.length === 0 && (
            <div className="text-sm text-slate-500">No bowling figures yet.</div>
          )}
        </div>
      </div>
    </div>
  )
}

function getInningsLabel(
  match: NonNullable<ReturnType<typeof useMatchStore.getState>["match"]>,
  innings: InningsRecord
) {
  const teamName = innings.battingTeam === "A" ? match.teamA : match.teamB
  return `${teamName} ${innings.inningsNumber}`
}

function formatOvers(balls: number) {
  return `${Math.floor(balls / 6)}.${balls % 6}`
}

function formatEconomy(balls: number, runs: number) {
  if (balls === 0) {
    return "0.00"
  }

  return ((runs * 6) / balls).toFixed(2)
}

function formatStrikeRate(runs: number, balls: number) {
  if (balls === 0) {
    return "0.00"
  }

  return ((runs * 100) / balls).toFixed(2)
}
