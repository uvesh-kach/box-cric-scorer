"use client"

import { useEffect, useMemo, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { loadCompletedMatchById } from "@/lib/storage"
import {
  getInningsRecords,
  getInningsScorecard,
  getMatchResultSummary,
} from "@/lib/match-summary"
import { InningsRecord, MatchState } from "@/lib/types"

export default function SeriesMatchDetailPage() {
  const params = useParams()
  const router = useRouter()
  const seriesId = params.seriesId as string
  const matchId = params.matchId as string
  const [match, setMatch] = useState<MatchState | null>(null)
  const [activeInnings, setActiveInnings] = useState<1 | 2 | null>(null)

  useEffect(() => {
    const completedMatch = loadCompletedMatchById(matchId)
    if (completedMatch) {
      setMatch(completedMatch)
    }
  }, [matchId])

  const inningsRecords = useMemo(() => {
    if (!match) {
      return []
    }
    return getInningsRecords(match)
  }, [match])

  if (!match) {
    return (
      <div className="min-h-screen bg-[radial-gradient(circle_at_top,#fde68a,transparent_26%),linear-gradient(180deg,#fff7ed_0%,#ffffff_45%,#f8fafc_100%)] px-3 py-4">
        <div className="mx-auto max-w-3xl">
          <div className="rounded-2xl border p-4">
            <div className="text-lg font-semibold">Match not found</div>
            <p className="mt-2 text-sm text-slate-500">
              Could not find the requested match.
            </p>
            <button
              onClick={() => router.push(`/series/${seriesId}/summary`)}
              className="mt-4 rounded-xl border bg-slate-900 px-4 py-2 text-sm font-medium text-white"
            >
              Back to Series
            </button>
          </div>
        </div>
      </div>
    )
  }

  const summary = getMatchResultSummary(match)
  const resolvedActiveInnings =
    activeInnings ?? inningsRecords[inningsRecords.length - 1]?.inningsNumber ?? 1
  const selectedInnings =
    inningsRecords.find((entry) => entry.inningsNumber === resolvedActiveInnings) ??
    inningsRecords[0]

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,#fde68a,transparent_26%),linear-gradient(180deg,#fff7ed_0%,#ffffff_45%,#f8fafc_100%)] px-3 py-4 pb-24">
      <div className="mx-auto max-w-3xl space-y-4">
        {/* Match Header */}
        <div className="rounded-[28px] border border-amber-200 bg-white/90 p-4 shadow-sm backdrop-blur">
          <div className="inline-flex items-center gap-2 rounded-full border border-amber-300 bg-amber-100 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.22em] text-amber-900">
            Match Summary
          </div>
          <div className="mt-3 text-lg font-semibold">
            {match.teamA} vs {match.teamB}
          </div>
          <div className="mt-2 text-2xl font-bold">{summary.headline}</div>
          {summary.detail && (
            <div className="mt-1 text-sm text-slate-500">{summary.detail}</div>
          )}
        </div>

        {/* Innings Selector */}
        <div className="grid grid-cols-2 gap-2">
          {inningsRecords.map((innings) => (
            <button
              key={innings.inningsNumber}
              onClick={() => setActiveInnings(innings.inningsNumber)}
              className={`rounded-xl px-3 py-3 text-left text-sm font-medium flex justify-between align-middle ${
                resolvedActiveInnings === innings.inningsNumber
                  ? "bg-slate-900 text-white"
                  : "border"
              }`}
            >
              <div>{getInningsLabel(match, innings)}</div>
              <div
                className={`${
                  resolvedActiveInnings === innings.inningsNumber
                    ? "text-slate-200"
                    : "text-slate-500"
                }`}
              >
                {innings.score}/{innings.wickets} ({innings.overs}.{innings.balls})
              </div>
            </button>
          ))}
        </div>

        {/* Innings Scorecard */}
        {selectedInnings && (
          <InningsScorecard match={match} innings={selectedInnings} />
        )}
      </div>

      <div className="fixed inset-x-0 bottom-0 border-t border-slate-200 bg-white/95 px-3 py-3 backdrop-blur">
        <div className="mx-auto max-w-3xl">
          <button
            onClick={() => router.push(`/series/${seriesId}/summary`)}
            className="w-full rounded-xl border bg-slate-900 px-4 py-3 text-sm font-medium text-white"
          >
            Back to Series
          </button>
        </div>
      </div>
    </div>
  )
}

function InningsScorecard({
  match,
  innings,
}: {
  match: MatchState
  innings: InningsRecord
}) {
  const scorecard = getInningsScorecard(match, innings)
  const bowlingTeamName = innings.battingTeam === "A" ? match.teamB : match.teamA

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border bg-white/90 p-4 shadow-sm backdrop-blur">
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
              className="grid grid-cols-[minmax(0,1.5fr)_4.5rem_4.5rem_4rem] gap-x-2 gap-y-1 rounded-xl border px-3 py-3 text-sm"
            >
              <div className="min-w-0 font-medium truncate">
                {entry.player.name}
              </div>
              <div className="text-right font-semibold">
                {entry.runs}({entry.balls})
              </div>
              <div className="text-right font-semibold">
                {entry.fours}/{entry.sixes}
              </div>
              <div className="text-right font-semibold">
                {formatStrikeRate(entry.runs, entry.balls)}
              </div>
              {entry.dismissal && (
                <div className="col-span-4 text-xs text-slate-500 mt-0.5">
                  {entry.dismissal}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border bg-white/90 p-4 shadow-sm backdrop-blur">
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
              <div className="text-right font-semibold">
                {formatEconomy(entry.balls, entry.runs)}
              </div>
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

function getInningsLabel(match: MatchState, innings: InningsRecord) {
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