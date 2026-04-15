"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { ChevronDown, ChevronUp, Trophy, Swords } from "lucide-react"
import type { HistoryEntry, HistoryMatchSummary, HistoryResponse, HistorySeriesEntry } from "@/lib/history"

function MatchCard({ match }: { match: HistoryMatchSummary }) {
  return (
    <Link
      href={`/history/${match.id}`}
      className="flex items-start justify-between gap-3 rounded-2xl border border-slate-200 bg-gradient-to-r from-white to-slate-50 px-4 py-3 transition hover:shadow-sm"
    >
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm font-semibold text-slate-900">
          {match.teamA} vs {match.teamB}
        </div>
        <div className="mt-1 text-[13px] leading-5 text-slate-500">{match.resultText}</div>
      </div>
      <div className="shrink-0 text-xs text-slate-400">{match.oversPerInnings}ov</div>
    </Link>
  )
}

function SeriesGroup({ entry }: { entry: HistorySeriesEntry }) {
  const [open, setOpen] = useState(true)

  return (
    <div className="overflow-hidden rounded-[28px] border border-amber-200 bg-white/90 shadow-sm backdrop-blur">
      <div className="flex items-start gap-3 px-4 py-3">
        <button
          onClick={() => setOpen((value) => !value)}
          className="flex min-w-0 flex-1 items-center gap-3 text-left"
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
            <Trophy className="size-4" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-semibold text-slate-900">
              {entry.teamA} vs {entry.teamB}
            </div>
            <div className="text-xs text-slate-500">
              {entry.matches.length} {entry.matches.length === 1 ? "match" : "matches"} - {entry.resultText}
            </div>
          </div>
          {open ? (
            <ChevronUp className="size-4 shrink-0 text-slate-400" />
          ) : (
            <ChevronDown className="size-4 shrink-0 text-slate-400" />
          )}
        </button>

        <Link
          href={`/series/${entry.seriesId}/summary`}
          className="shrink-0 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900 transition hover:bg-amber-100"
        >
          Series summary
        </Link>
      </div>

      {open && (
        <div className="space-y-2 border-t border-amber-100 px-3 pb-3 pt-2">
          {entry.matches.map((match, index) => (
            <div key={match.id} className="flex items-start gap-2">
              <span className="mt-3 w-5 shrink-0 text-center text-[11px] font-bold text-slate-400">
                {index + 1}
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

function StandaloneCard({ match }: { match: HistoryMatchSummary }) {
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
          <div className="mt-1 text-[13px] leading-5 text-slate-500">{match.resultText}</div>
        </div>
        <div className="shrink-0 text-xs text-slate-400">{match.oversPerInnings}ov</div>
      </div>
    </Link>
  )
}

export default function HistoryPage() {
  const [entries, setEntries] = useState<HistoryEntry[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const controller = new AbortController()

    async function loadHistory() {
      try {
        setIsLoading(true)
        setError(null)

        const response = await fetch("/api/history", {
          cache: "no-store",
          signal: controller.signal,
        })

        if (!response.ok) {
          throw new Error("Unable to load history")
        }

        const data: HistoryResponse = await response.json()
        setEntries(data.entries)
      } catch (fetchError) {
        if (controller.signal.aborted) {
          return
        }

        console.error("History page fetch error:", fetchError)
        setError("Could not load match history from the database.")
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false)
        }
      }
    }

    loadHistory()

    return () => controller.abort()
  }, [])

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,#fde68a,transparent_26%),linear-gradient(180deg,#fff7ed_0%,#ffffff_45%,#f8fafc_100%)] px-3 py-4 pb-12">
      <div className="mx-auto max-w-3xl space-y-4">
        <div className="rounded-[28px] border border-amber-200 bg-white/90 p-4 shadow-sm backdrop-blur">
          <div className="inline-flex items-center gap-2 rounded-full border border-amber-300 bg-amber-100 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.22em] text-amber-900">
            Match History
          </div>
        </div>

        {isLoading && (
          <div className="space-y-3">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="h-20 animate-pulse rounded-[28px] border border-slate-200 bg-white/90"
              />
            ))}
          </div>
        )}

        {!isLoading && error && (
          <div className="rounded-[28px] border border-rose-200 bg-white/90 px-4 py-8 text-center shadow-sm backdrop-blur">
            <p className="text-sm text-rose-600">{error}</p>
            <Link
              href="/"
              className="mt-4 inline-block rounded-2xl bg-slate-900 px-5 py-2.5 text-sm font-medium text-white"
            >
              Go to dashboard
            </Link>
          </div>
        )}

        {!isLoading && !error && entries.length === 0 && (
          <div className="rounded-[28px] border border-slate-200 bg-white/90 px-4 py-8 text-center shadow-sm backdrop-blur">
            <p className="text-sm text-slate-500">No completed matches yet.</p>
            <Link
              href="/"
              className="mt-4 inline-block rounded-2xl bg-slate-900 px-5 py-2.5 text-sm font-medium text-white"
            >
              Go to dashboard
            </Link>
          </div>
        )}

        {!isLoading &&
          !error &&
          entries.map((entry) =>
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
