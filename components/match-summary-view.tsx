"use client"

import { useMemo, useState } from "react"
import { Trophy } from "lucide-react"
import { MatchState, InningsRecord } from "@/lib/types"
import {
  getInningsRecords,
  getInningsScorecard,
  getMatchResultSummary,
  calculatePlayerOfTheMatch,
} from "@/lib/match-summary"

type MatchSummaryViewProps = {
  match: MatchState
  headerAction?: React.ReactNode
  headerSubtitle?: string
  bannerActions?: React.ReactNode
  footerActions?: React.ReactNode
}

export default function MatchSummaryView({
  match,
  headerAction,
  headerSubtitle,
  bannerActions,
  footerActions
}: MatchSummaryViewProps) {
  const [activeInnings, setActiveInnings] = useState<1 | 2 | null>(null)

  const inningsRecords = useMemo(() => {
    return getInningsRecords(match)
  }, [match])

  const summary = getMatchResultSummary(match)
  const ptm = match.status === "completed" ? calculatePlayerOfTheMatch(match) : null

  const resolvedActiveInnings =
    activeInnings ?? inningsRecords[inningsRecords.length - 1]?.inningsNumber ?? 1
  const selectedInnings =
    inningsRecords.find((entry) => entry.inningsNumber === resolvedActiveInnings) ??
    inningsRecords[0]

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border p-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <div className="text-xl font-semibold">
              {match.teamA} vs {match.teamB}
            </div>
            {headerSubtitle && <div className="mt-1 text-sm text-slate-500">{headerSubtitle}</div>}
          </div>
          {headerAction && <div>{headerAction}</div>}
        </div>

        <div className="mt-2">
          <div className="text-2xl font-bold">{summary.headline}</div>
          {summary.detail && (
            <div className="mt-0.5 text-sm text-slate-500">{summary.detail}</div>
          )}
        </div>

        {ptm && (
          <div className="mt-3 flex items-center gap-3 rounded-xl bg-gradient-to-r from-amber-50 via-yellow-50 to-amber-50 border border-amber-200 px-3 py-2.5">
            {/* Trophy icon */}
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-amber-400/20 border border-amber-300 text-amber-600 shadow-sm">
              <Trophy className="h-4 w-4" />
            </div>

            {/* Name + stats */}
            <div className="min-w-0 flex-1">
              <div className="text-[9px] font-bold uppercase tracking-[0.2em] text-amber-500 leading-none mb-0.5">
                Player of the Match
              </div>
              <div className="text-sm font-bold text-amber-950 truncate leading-tight">
                {ptm.player.name}
              </div>
              <div className="mt-0.5 flex flex-wrap gap-x-2 gap-y-0.5">
                {ptm.runs > 0 && (
                  <span className="text-[11px] font-semibold text-amber-700">
                    {ptm.runs}<span className="font-normal opacity-70">R</span>
                  </span>
                )}
                {ptm.wickets > 0 && (
                  <span className="text-[11px] font-semibold text-amber-700">
                    {ptm.wickets}<span className="font-normal opacity-70">W</span>
                  </span>
                )}
                {ptm.catches > 0 && (
                  <span className="text-[11px] font-semibold text-amber-700">
                    {ptm.catches}<span className="font-normal opacity-70">C</span>
                  </span>
                )}
              </div>
            </div>
          </div>
        )}

        {bannerActions && (
          <div className="mt-3 flex gap-2">
            {bannerActions}
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 gap-2">
        {inningsRecords.map((innings) => (
          <button
            key={innings.inningsNumber}
            onClick={() => setActiveInnings(innings.inningsNumber)}
            className={`flex justify-between align-middle rounded-xl px-3 py-3 text-left text-sm font-medium ${resolvedActiveInnings === innings.inningsNumber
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

      {selectedInnings && (
        <InningsScorecard match={match} innings={selectedInnings} />
      )}

      {footerActions && (
        <div className={`grid gap-2 ${match.status === "completed" ? "grid-cols-2" : "grid-cols-1"}`}>
          {footerActions}
        </div>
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
