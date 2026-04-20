"use client"

import { useMemo, useState } from "react"
import { Trophy } from "lucide-react"
import type { HistoryMatchDetail } from "@/lib/history"
import type { InningsRecord, MatchState } from "@/lib/types"
import {
  calculatePlayerOfTheMatch,
  getInningsRecords,
  getInningsScorecard,
  getMatchResultSummary,
} from "@/lib/match-summary"

type BaseProps = {
  headerAction?: React.ReactNode
  headerSubtitle?: React.ReactNode
  bannerActions?: React.ReactNode
  footerActions?: React.ReactNode
}

type MatchSummaryViewProps =
  | (BaseProps & { match: MatchState; historyMatch?: never })
  | (BaseProps & { historyMatch: HistoryMatchDetail; match?: never })

type ResolvedInnings = {
  key: string
  label: string
  score: string
  bowlingTeamName: string
  batting: {
    playerId: string
    playerName: string
    runs: number
    balls: number
    fours: number
    sixes: number
    dismissal: string
  }[]
  bowling: {
    playerId: string
    playerName: string
    balls: number
    runs: number
    wickets: number
  }[]
}

type ResolvedPlayerOfTheMatch = {
  playerName: string
  runs: number
  wickets: number
} | null

type ResolvedSummary = {
  teamA: string
  teamB: string
  resultText: string
  innings: ResolvedInnings[]
  playerOfTheMatch: ResolvedPlayerOfTheMatch
  isCompleted: boolean
}

export default function MatchSummaryView(props: MatchSummaryViewProps) {
  const [activeInningsKey, setActiveInningsKey] = useState<string | null>(null)

  const resolved = useMemo<ResolvedSummary>(() => {
    if (props.historyMatch) {
      const historyMatch = props.historyMatch

      return {
        teamA: historyMatch.teamA,
        teamB: historyMatch.teamB,
        resultText: historyMatch.resultText,
        innings: historyMatch.innings.map((innings, index) => ({
          key: innings.inningsId,
          label: getResolvedInningsLabel(innings.teamName, index),
          score: `${innings.totalRuns}/${innings.wickets} (${innings.overs}.${innings.balls})`,
          bowlingTeamName: innings.bowlingTeamName,
          batting: innings.batting,
          bowling: innings.bowling,
        })),
        playerOfTheMatch: historyMatch.playerOfTheMatch
          ? {
              playerName: historyMatch.playerOfTheMatch.playerName,
              runs: historyMatch.playerOfTheMatch.runs,
              wickets: historyMatch.playerOfTheMatch.wickets,
            }
          : null,
        isCompleted: true,
      }
    }

    const summary = getMatchResultSummary(props.match)
    const playerOfTheMatch = props.match.status === "completed"
      ? calculatePlayerOfTheMatch(props.match)
      : null

    return {
      teamA: props.match.teamA,
      teamB: props.match.teamB,
      resultText: formatResultText(summary.headline, summary.detail),
      innings: getInningsRecords(props.match).map((innings) =>
        buildResolvedLiveInnings(props.match, innings)
      ),
      playerOfTheMatch: playerOfTheMatch
        ? {
            playerName: playerOfTheMatch.player.name,
            runs: playerOfTheMatch.runs,
            wickets: playerOfTheMatch.wickets,
          }
        : null,
      isCompleted: props.match.status === "completed",
    }
  }, [props])

  const selectedInnings =
    resolved.innings.find((innings) => innings.key === activeInningsKey) ??
    resolved.innings[resolved.innings.length - 1]

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border p-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <div className="text-xl font-semibold">
              {resolved.teamA} vs {resolved.teamB}
            </div>
            {props.headerSubtitle && (
              <div className="mt-1 text-sm text-slate-500">{props.headerSubtitle}</div>
            )}
          </div>
          {props.headerAction && <div>{props.headerAction}</div>}
        </div>

        {resolved.resultText && (
          <div className="mt-3 text-sm font-medium text-slate-600">{resolved.resultText}</div>
        )}

        {resolved.playerOfTheMatch && (
          <div className="mt-3 flex items-center gap-3 rounded-xl border border-amber-200 bg-gradient-to-r from-amber-50 via-yellow-50 to-amber-50 px-3 py-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-amber-300 bg-amber-400/20 text-amber-600 shadow-sm">
              <Trophy className="h-4 w-4" />
            </div>

            <div className="min-w-0 flex-1">
              <div className="mb-0.5 text-[10px] font-bold uppercase leading-none tracking-[0.2em] text-amber-500">
                Player of the Match
              </div>
              <div className="flex items-end gap-3 text-amber-950">
                <div className="truncate font-bold leading-tight">
                  {resolved.playerOfTheMatch.playerName}
                </div>
                <div>|</div>
                <div className="flex flex-wrap gap-x-2 gap-y-0.5 text-sm font-bold">
                  {resolved.playerOfTheMatch.runs > 0 && (
                    <span>
                      {resolved.playerOfTheMatch.runs}
                      <span className="font-normal opacity-70"> Runs</span>
                    </span>
                  )}
                  {resolved.playerOfTheMatch.wickets > 0 && (
                    <span>
                      {resolved.playerOfTheMatch.wickets}
                      <span className="font-normal opacity-70"> Wkts</span>
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {props.bannerActions && <div className="mt-3 flex gap-2">{props.bannerActions}</div>}
      </div>

      {resolved.innings.length > 0 && (
        <div className={`grid gap-2 ${resolved.innings.length > 1 ? "grid-cols-2" : "grid-cols-1"}`}>
          {resolved.innings.map((innings) => (
            <button
              key={innings.key}
              onClick={() => setActiveInningsKey(innings.key)}
              className={`flex justify-between rounded-xl px-3 py-3 text-left text-sm font-medium ${
                selectedInnings?.key === innings.key ? "bg-slate-900 text-white" : "border"
              }`}
            >
              <div>{innings.label}</div>
              <div className={selectedInnings?.key === innings.key ? "text-slate-200" : "text-slate-500"}>
                {innings.score}
              </div>
            </button>
          ))}
        </div>
      )}

      {selectedInnings && <InningsScorecard innings={selectedInnings} />}

      {props.footerActions && (
        <div className={`grid gap-2 ${resolved.isCompleted ? "grid-cols-2" : "grid-cols-1"}`}>
          {props.footerActions}
        </div>
      )}
    </div>
  )
}

function buildResolvedLiveInnings(match: MatchState, innings: InningsRecord): ResolvedInnings {
  const scorecard = getInningsScorecard(match, innings)
  const teamName = innings.battingTeam === "A" ? match.teamA : match.teamB
  const bowlingTeamName = innings.battingTeam === "A" ? match.teamB : match.teamA

  return {
    key: String(innings.inningsNumber),
    label: getResolvedInningsLabel(teamName, innings.inningsNumber - 1),
    score: `${innings.score}/${innings.wickets} (${innings.overs}.${innings.balls})`,
    bowlingTeamName,
    batting: scorecard.batting.map((entry) => ({
      playerId: entry.player.id,
      playerName: entry.player.name,
      runs: entry.runs,
      balls: entry.balls,
      fours: entry.fours,
      sixes: entry.sixes,
      dismissal: entry.dismissal,
    })),
    bowling: scorecard.bowling.map((entry) => ({
      playerId: entry.player.id,
      playerName: entry.player.name,
      balls: entry.balls,
      runs: entry.runs,
      wickets: entry.wickets,
    })),
  }
}

function InningsScorecard({ innings }: { innings: ResolvedInnings }) {
  return (
    <div className="space-y-4">
      <div className="rounded-2xl border p-4">
        <div className="mb-3 text-sm font-semibold">Batting</div>
        <div className="space-y-2">
          {innings.batting.length > 0 && (
            <div className="grid grid-cols-[minmax(0,1.5fr)_4.5rem_4.5rem_4rem] gap-2 rounded-xl bg-slate-50 px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">
              <div>Batter</div>
              <div className="text-right">R</div>
              <div className="text-right">4s/6s</div>
              <div className="text-right">SR</div>
            </div>
          )}
          {innings.batting.map((entry) => (
            <div
              key={entry.playerId}
              className="grid grid-cols-[minmax(0,1.5fr)_4.5rem_4.5rem_4rem] gap-2 rounded-xl border px-3 py-3 text-sm"
            >
              <div className="min-w-0">
                <div className="truncate font-medium">{entry.playerName}</div>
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
          {innings.batting.length === 0 && (
            <div className="text-sm text-slate-500">No batting data available.</div>
          )}
        </div>
      </div>

      <div className="rounded-2xl border p-4">
        <div className="mb-3 text-sm font-semibold">Bowling - {innings.bowlingTeamName}</div>
        <div className="space-y-2">
          {innings.bowling.length > 0 && (
            <div className="grid grid-cols-[minmax(0,1fr)_3rem_3rem_3rem_4rem] gap-2 rounded-xl bg-slate-50 px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">
              <div>Bowler</div>
              <div className="text-right">O</div>
              <div className="text-right">R</div>
              <div className="text-right">W</div>
              <div className="text-right">Econ</div>
            </div>
          )}
          {innings.bowling.map((entry) => (
            <div
              key={entry.playerId}
              className="grid grid-cols-[minmax(0,1fr)_3rem_3rem_3rem_4rem] gap-2 rounded-xl border px-3 py-3 text-sm"
            >
              <div className="truncate font-medium">{entry.playerName}</div>
              <div className="text-right font-semibold">{formatOvers(entry.balls)}</div>
              <div className="text-right font-semibold">{entry.runs}</div>
              <div className="text-right font-semibold">{entry.wickets}</div>
              <div className="text-right font-semibold">{formatEconomy(entry.balls, entry.runs)}</div>
            </div>
          ))}
          {innings.bowling.length === 0 && (
            <div className="text-sm text-slate-500">No bowling figures yet.</div>
          )}
        </div>
      </div>
    </div>
  )
}

function getResolvedInningsLabel(teamName: string, index: number) {
  return index === 0 ? `${teamName}` : `${teamName}`
}

function formatResultText(headline: string, detail: string) {
  if (!detail) {
    return headline
  }

  if (/won$/i.test(headline) && /^won by /i.test(detail)) {
    return `${headline} ${detail.replace(/^won /i, "").toLowerCase()}`
  }

  return `${headline} - ${detail}`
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
