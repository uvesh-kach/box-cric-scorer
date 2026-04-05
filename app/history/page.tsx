"use client"

import Link from "next/link"
import { useEffect, useMemo, useState } from "react"
import { ChevronDown, ChevronUp, Trophy, Swords } from "lucide-react"
import { MatchState } from "@/lib/types"
import { loadCompletedMatches } from "@/lib/storage"
import { getMatchResultSummary } from "@/lib/match-summary"
import { calculateSeriesStanding } from "@/lib/series"

// ─── Data helpers ────────────────────────────────────────────────────────────

type GroupedEntry =
  | { kind: "series"; seriesId: string; matches: MatchState[] }
  | { kind: "standalone"; match: MatchState }

function groupMatches(matches: MatchState[]): GroupedEntry[] {
  const visited = new Set<string>()
  const groups: GroupedEntry[] = []

  for (const match of matches) {
    if (visited.has(match.id)) continue
    visited.add(match.id)

    const siblings = matches.filter(
      (m) => m.seriesId === match.seriesId && !visited.has(m.id)
    )

    // A match is part of a series when other matches share the same seriesId
    const isSeriesMatch = siblings.length > 0 || match.id !== match.seriesId

    if (isSeriesMatch) {
      const allSiblings = matches.filter((m) => m.seriesId === match.seriesId)
      allSiblings.forEach((m) => visited.add(m.id))
      groups.push({ kind: "series", seriesId: match.seriesId, matches: allSiblings })
    } else {
      groups.push({ kind: "standalone", match })
    }
  }

  return groups
}

function getSeriesResult(matches: MatchState[]): string {
  if (matches.length === 0) return ""
  const standing = calculateSeriesStanding(matches[0], matches)
  const { teamA, teamB, teamAWins, teamBWins } = standing
  if (teamAWins > teamBWins) return `${teamA} won ${teamAWins}–${teamBWins}`
  if (teamBWins > teamAWins) return `${teamB} won ${teamBWins}–${teamAWins}`
  return `Tied ${teamAWins}–${teamBWins}`
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function MatchCard({ match }: { match: MatchState }) {
  const summary = getMatchResultSummary(match)
  return (
    <Link
      href={`/history/${match.id}`}
      className="flex items-start justify-between gap-3 rounded-2xl border border-slate-200 bg-gradient-to-r from-white to-slate-50 px-4 py-3 transition hover:shadow-sm"
    >
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm font-semibold text-slate-900">
          {match.teamA} vs {match.teamB}
        </div>
        <div className="mt-0.5 text-sm font-medium text-slate-700">{summary.headline}</div>
        {summary.detail && (
          <div className="mt-0.5 text-xs text-slate-400">{summary.detail}</div>
        )}
      </div>
      <div className="shrink-0 text-xs text-slate-400">{match.oversPerInnings}ov</div>
    </Link>
  )
}

function SeriesGroup({ entry }: { entry: Extract<GroupedEntry, { kind: "series" }> }) {
  const [open, setOpen] = useState(true)
  const { matches } = entry
  const first = matches[0]
  const seriesResult = getSeriesResult(matches)

  return (
    <div className="rounded-[28px] border border-amber-200 bg-white/90 shadow-sm backdrop-blur overflow-hidden">
      {/* Series header — tap to collapse */}
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center gap-3 px-4 py-3 text-left"
      >
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
          <Trophy className="size-4" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-semibold text-slate-900">
            {first.teamA} vs {first.teamB}
          </div>
          <div className="text-xs text-slate-500">
            {matches.length} {matches.length === 1 ? "match" : "matches"} · {seriesResult}
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {/* Win counters */}
          {(() => {
            const standing = calculateSeriesStanding(first, matches)
            return (
              <div className="flex items-center gap-1 text-xs font-semibold">
                <span className="rounded-lg bg-emerald-100 px-2 py-0.5 text-emerald-800">
                  {standing.teamAWins}
                </span>
                <span className="text-slate-400">–</span>
                <span className="rounded-lg bg-blue-100 px-2 py-0.5 text-blue-800">
                  {standing.teamBWins}
                </span>
              </div>
            )
          })()}
          {open ? (
            <ChevronUp className="size-4 text-slate-400" />
          ) : (
            <ChevronDown className="size-4 text-slate-400" />
          )}
        </div>
      </button>

      {/* Match list */}
      {open && (
        <div className="border-t border-amber-100 px-3 pb-3 pt-2 space-y-2">
          {matches.map((match, idx) => (
            <div key={match.id} className="flex items-start gap-2">
              <span className="mt-3 text-[11px] font-bold text-slate-400 w-5 shrink-0 text-center">
                {idx + 1}
              </span>
              <div className="min-w-0 flex-1">
                <MatchCard match={match} />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function StandaloneCard({ match }: { match: MatchState }) {
  const summary = getMatchResultSummary(match)
  return (
    <Link
      href={`/history/${match.id}`}
      className="block rounded-[28px] border border-slate-200 bg-white/90 px-4 py-4 shadow-sm backdrop-blur transition hover:shadow-md"
    >
      <div className="flex items-center gap-3">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
          <Swords className="size-4" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-semibold text-slate-900">
            {match.teamA} vs {match.teamB}
          </div>
          <div className="mt-0.5 text-sm font-medium text-slate-700">{summary.headline}</div>
          {summary.detail && (
            <div className="mt-0.5 text-xs text-slate-400">{summary.detail}</div>
          )}
        </div>
        <div className="shrink-0 text-xs text-slate-400">{match.oversPerInnings}ov</div>
      </div>
    </Link>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function HistoryPage() {
  const [completedMatches, setCompletedMatches] = useState<MatchState[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    setCompletedMatches(loadCompletedMatches())
    setIsLoading(false)
  }, [])

  const groups = useMemo(() => groupMatches(completedMatches), [completedMatches])

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,#fde68a,transparent_26%),linear-gradient(180deg,#fff7ed_0%,#ffffff_45%,#f8fafc_100%)] px-3 py-4 pb-12">
      <div className="mx-auto max-w-3xl space-y-4">

        {/* ── Header ─────────────────────────────────────────────────────── */}
        <div className="rounded-[28px] border border-amber-200 bg-white/90 p-4 shadow-sm backdrop-blur">
          <div className="inline-flex items-center gap-2 rounded-full border border-amber-300 bg-amber-100 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.22em] text-amber-900">
            Match History
          </div>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-slate-950">
            {isLoading
              ? "Loading…"
              : completedMatches.length === 0
              ? "No matches yet"
              : `${completedMatches.length} ${completedMatches.length === 1 ? "match" : "matches"} played`}
          </h1>
        </div>

        {/* ── Loading skeleton ────────────────────────────────────────────── */}
        {isLoading && (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-20 animate-pulse rounded-[28px] border border-slate-200 bg-white/90"
              />
            ))}
          </div>
        )}

        {/* ── Empty state ──────────────────────────────────────────────────── */}
        {!isLoading && completedMatches.length === 0 && (
          <div className="rounded-[28px] border border-slate-200 bg-white/90 px-4 py-8 text-center shadow-sm backdrop-blur">
            <p className="text-sm text-slate-500">No completed matches yet.</p>
            <Link
              href="/dashboard"
              className="mt-4 inline-block rounded-2xl bg-slate-900 px-5 py-2.5 text-sm font-medium text-white"
            >
              Go to dashboard
            </Link>
          </div>
        )}

        {/* ── Groups ──────────────────────────────────────────────────────── */}
        {!isLoading &&
          groups.map((entry) =>
            entry.kind === "series" ? (
              <SeriesGroup key={entry.seriesId} entry={entry} />
            ) : (
              <StandaloneCard key={entry.match.id} match={entry.match} />
            )
          )}
      </div>
    </div>
  )
}
