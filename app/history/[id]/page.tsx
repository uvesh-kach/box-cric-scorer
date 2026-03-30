"use client"

import { useEffect, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import Link from "next/link"
import { MatchState, InningsRecord } from "@/lib/types"
import { Trophy } from "lucide-react"
import { getInningsRecords, getInningsScorecard, getMatchResultSummary, calculatePlayerOfTheMatch } from "@/lib/match-summary"
import { loadCompletedMatchById } from "@/lib/storage"

export default function HistoryMatchDetailPage() {
  const params = useParams() as { id?: string }
  const router = useRouter()
  const [match, setMatch] = useState<MatchState | null>(null)
  const [activeInnings, setActiveInnings] = useState<1 | 2 | null>(null)

  useEffect(() => {
    if (!params.id) {
      return
    }

    const found = loadCompletedMatchById(params.id)
    if (!found) {
      setMatch(null)
      return
    }

    setMatch(found)
  }, [params.id])

  if (!params.id) {
    return (
      <div className="p-4">
        <p>Match ID missing.</p>
        <Link href="/history" className="mt-2 inline-block text-slate-700 underline">
          Back to history
        </Link>
      </div>
    )
  }

  if (!match) {
    return (
      <div className="p-4">
        <p>No match found.</p>
        <button
          onClick={() => router.push("/history")}
          className="mt-2 rounded-lg border px-3 py-2 text-sm"
        >
          Back to history
        </button>
      </div>
    )
  }

  const summary = getMatchResultSummary(match)
  const ptm = match.status === "completed" ? calculatePlayerOfTheMatch(match) : null
  const inningsRecords = getInningsRecords(match)
  const resolvedActiveInnings = activeInnings ?? inningsRecords[inningsRecords.length - 1]?.inningsNumber ?? 1
  const selectedInnings = inningsRecords.find((entry) => entry.inningsNumber === resolvedActiveInnings) ?? inningsRecords[0]

  return (
    <div className="space-y-4 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border p-4">
        <div>
          <h1 className="text-2xl font-semibold">
            {match.teamA} vs {match.teamB}
          </h1>
          <div className="mt-1 text-sm text-slate-500">Completed match details</div>
        </div>

        <Link
          href="/history"
          className="rounded-lg border px-3 py-2 text-sm"
        >
          Back to history
        </Link>
      </div>

      <div className="rounded-2xl border p-4">
        <div className="text-lg font-semibold">{summary.headline}</div>
        {summary.detail && <div className="mt-1 text-slate-500">{summary.detail}</div>}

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
      </div>

      <div className="grid grid-cols-2 gap-2">
        {inningsRecords.map((innings) => (
          <button
            key={innings.inningsNumber}
            onClick={() => setActiveInnings(innings.inningsNumber)}
            className={`rounded-xl border px-3 py-2 text-left text-sm font-medium ${resolvedActiveInnings === innings.inningsNumber ? "bg-slate-900 text-white" : ""
              }`}
          >
            {innings.battingTeam === "A" ? match.teamA : match.teamB} {innings.inningsNumber}
          </button>
        ))}
      </div>

      {selectedInnings && (
        <InningsScorecard match={match} innings={selectedInnings} />
      )}
    </div>
  )
}

function InningsScorecard({ match, innings }: { match: MatchState; innings: InningsRecord }) {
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
            <div key={entry.player.id} className="grid grid-cols-[minmax(0,1.5fr)_4.5rem_4.5rem_4rem] gap-2 rounded-xl border px-3 py-3 text-sm">
              <div className="min-w-0">
                <div className="truncate font-medium">{entry.player.name}</div>
                <div className="text-xs text-slate-500">{entry.dismissal}</div>
              </div>
              <div className="text-right font-semibold">{entry.runs}({entry.balls})</div>
              <div className="text-right font-semibold">{entry.fours}/{entry.sixes}</div>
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
            <div key={entry.player.id} className="grid grid-cols-[minmax(0,1fr)_3rem_3rem_3rem_4rem] gap-2 rounded-xl border px-3 py-3 text-sm">
              <div className="truncate font-medium">{entry.player.name}</div>
              <div className="text-right font-semibold">{formatOvers(entry.balls)}</div>
              <div className="text-right font-semibold">{entry.runs}</div>
              <div className="text-right font-semibold">{entry.wickets}</div>
              <div className="text-right font-semibold">{formatEconomy(entry.balls, entry.runs)}</div>
            </div>
          ))}

          {scorecard.bowling.length === 0 && (
            <div className="text-sm text-slate-500">No bowling figures.</div>
          )}
        </div>
      </div>
    </div>
  )
}

function formatOvers(balls: number) {
  return `${Math.floor(balls / 6)}.${balls % 6}`
}

function formatEconomy(balls: number, runs: number) {
  if (balls === 0) return "0.00"
  return ((runs * 6) / balls).toFixed(2)
}

function formatStrikeRate(runs: number, balls: number) {
  if (balls === 0) return "0.00"
  return ((runs * 100) / balls).toFixed(2)
}
