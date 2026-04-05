"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { ArrowRight, Plus, RefreshCw, RotateCcw } from "lucide-react"
import { useCreateMatchStore } from "@/store/createMatchStore"
import { useMatchStore } from "@/store/matchStore"
import { Player } from "@/lib/types"

export default function RematchPage() {
  const router = useRouter()
  const create = useCreateMatchStore()
  const { match, hydrated, hydrateMatch } = useMatchStore()

  const [players, setPlayersList] = useState<Player[]>([])
  const [name, setName] = useState("")
  const [isAdding, setIsAdding] = useState(false)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    hydrateMatch()
  }, [hydrateMatch])

  useEffect(() => {
    if (match && create.playersA.length === 0 && create.playersB.length === 0) {
      create.preloadFromMatch(match)
    }
  }, [create, match])

  useEffect(() => {
    const fetchPlayers = async () => {
      setIsLoading(true)
      try {
        const res = await fetch("/api/players", { cache: "no-store" })
        const data = (await res.json()) as Player[]
        setPlayersList(data)
      } finally {
        setIsLoading(false)
      }
    }
    fetchPlayers()
  }, [])

  const addPlayer = async () => {
    const trimmedName = name.trim()
    if (!trimmedName) return
    setIsAdding(true)
    try {
      const res = await fetch("/api/players", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: trimmedName }),
      })
      const newPlayer = (await res.json()) as Player
      setPlayersList((current) => [newPlayer, ...current])
      setName("")
    } finally {
      setIsAdding(false)
    }
  }

  const toggleTeam = (player: Player, team: "A" | "B") => {
    const nextA = create.playersA.filter((entry) => entry.id !== player.id)
    const nextB = create.playersB.filter((entry) => entry.id !== player.id)

    if (team === "A") {
      if (create.playersA.some((entry) => entry.id === player.id)) {
        create.setPlayers("A", nextA)
        create.setPlayers("B", nextB)
        return
      }
      create.setPlayers("A", [...nextA, player])
      create.setPlayers("B", nextB)
      return
    }

    if (create.playersB.some((entry) => entry.id === player.id)) {
      create.setPlayers("A", nextA)
      create.setPlayers("B", nextB)
      return
    }
    create.setPlayers("A", nextA)
    create.setPlayers("B", [...nextB, player])
  }

  const canContinue = create.playersA.length >= 2 && create.playersB.length >= 2

  if (!hydrated) {
    return (
      <div className="min-h-screen bg-[radial-gradient(circle_at_top,#fde68a,transparent_26%),linear-gradient(180deg,#fff7ed_0%,#ffffff_45%,#f8fafc_100%)] px-3 py-4">
        <div className="mx-auto max-w-3xl space-y-4">
          <div className="rounded-[28px] border border-amber-200 bg-white/90 p-4 shadow-sm backdrop-blur animate-pulse">
            <div className="h-5 w-28 rounded-full bg-amber-100" />
            <div className="mt-3 h-6 w-44 rounded-lg bg-slate-200" />
          </div>
        </div>
      </div>
    )
  }

  if (!match && create.playersA.length === 0 && create.playersB.length === 0) {
    return (
      <div className="min-h-screen bg-[radial-gradient(circle_at_top,#fde68a,transparent_26%),linear-gradient(180deg,#fff7ed_0%,#ffffff_45%,#f8fafc_100%)] px-3 py-4">
        <div className="mx-auto max-w-3xl">
          <div className="rounded-[28px] border border-amber-200 bg-white/90 p-4 shadow-sm backdrop-blur">
            <div className="text-base font-semibold">No match to rematch</div>
            <p className="mt-1 text-sm text-slate-500">No finished match available for rematch.</p>
            <button
              onClick={() => router.push("/dashboard")}
              className="mt-4 rounded-2xl border bg-slate-900 px-4 py-2.5 text-sm font-medium text-white"
            >
              Go to Dashboard
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,#fde68a,transparent_26%),linear-gradient(180deg,#fff7ed_0%,#ffffff_45%,#f8fafc_100%)] px-3 py-4 pb-28">
      <div className="mx-auto max-w-3xl space-y-4">

        {/* ── Header card ─────────────────────────────────────────────────── */}
        <section className="rounded-[28px] border border-amber-200 bg-white/90 p-4 shadow-sm backdrop-blur">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 rounded-full border border-amber-300 bg-amber-100 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.22em] text-amber-900">
                <RotateCcw className="size-3" />
                Rematch
              </div>
              <h1 className="text-2xl font-semibold tracking-tight text-slate-950">
                {create.teamA && create.teamB
                  ? `${create.teamA} vs ${create.teamB}`
                  : "Rematch setup"}
              </h1>
            </div>

            {/* Team counters */}
            <div className="grid grid-cols-2 gap-2 text-sm">
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3">
                <div className="truncate font-semibold text-emerald-900">
                  {create.teamA || "Team A"}
                </div>
                <div className="mt-1 text-2xl font-semibold text-emerald-700">
                  {create.playersA.length}
                </div>
              </div>
              <div className="rounded-2xl border border-blue-200 bg-blue-50 px-4 py-3">
                <div className="truncate font-semibold text-blue-900">
                  {create.teamB || "Team B"}
                </div>
                <div className="mt-1 text-2xl font-semibold text-blue-700">
                  {create.playersB.length}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ── Match config card ───────────────────────────────────────────── */}
        <section className="rounded-[28px] border border-slate-200 bg-white/90 p-4 shadow-sm backdrop-blur space-y-3">
          <div className="text-xs font-bold uppercase tracking-[0.18em] text-slate-400">
            Match settings
          </div>

          <div className="flex items-center gap-3">
            <span className="text-sm text-slate-600">Overs</span>
            <input
              type="number"
              min={1}
              value={create.overs}
              onChange={(e) => create.setConfig({ overs: Number(e.target.value) || 0 })}
              className="h-11 w-24 rounded-2xl border border-slate-300 bg-white px-4 text-sm outline-none transition focus:border-amber-500"
            />
          </div>

          <div className="flex flex-col gap-2">
            <label className="flex cursor-pointer items-center gap-3 rounded-2xl border border-slate-200 px-4 py-3 text-sm font-medium text-slate-700">
              <input
                type="checkbox"
                checked={create.wideExtra}
                onChange={(e) => create.setConfig({ wideExtra: e.target.checked })}
                className="accent-amber-600"
              />
              Wide gives extra run
            </label>
            <label className="flex cursor-pointer items-center gap-3 rounded-2xl border border-slate-200 px-4 py-3 text-sm font-medium text-slate-700">
              <input
                type="checkbox"
                checked={create.noBallExtra}
                onChange={(e) => create.setConfig({ noBallExtra: e.target.checked })}
                className="accent-amber-600"
              />
              No ball gives extra run
            </label>
          </div>
        </section>

        {/* ── Add player card ─────────────────────────────────────────────── */}
        <section className="rounded-[28px] border border-slate-200 bg-white/90 p-4 shadow-sm backdrop-blur">
          <div className="flex gap-2">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !isAdding) void addPlayer()
              }}
              placeholder="Quick add player"
              className="h-11 w-full rounded-2xl border border-slate-300 bg-white px-4 text-sm outline-none transition focus:border-amber-500"
            />
            <button
              onClick={() => void addPlayer()}
              disabled={isAdding}
              className="h-11 rounded-2xl bg-slate-950 px-4 text-white disabled:opacity-60"
            >
              {isAdding ? (
                <RefreshCw className="size-4 animate-spin" />
              ) : (
                <Plus className="size-4" />
              )}
            </button>
          </div>
        </section>

        {/* ── Player list ─────────────────────────────────────────────────── */}
        <section className="rounded-[28px] border border-slate-200 bg-white/90 p-3 shadow-sm backdrop-blur">
          {isLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 6 }, (_, i) => (
                <div
                  key={i}
                  className="h-14 animate-pulse rounded-2xl border border-slate-200 bg-slate-50"
                />
              ))}
            </div>
          ) : players.length === 0 ? (
            <div className="py-6 text-center text-sm text-slate-400">
              No players yet. Add one above.
            </div>
          ) : (
            <div className="space-y-2">
              {players.map((player) => {
                const inA = create.playersA.some((e) => e.id === player.id)
                const inB = create.playersB.some((e) => e.id === player.id)

                return (
                  <div
                    key={player.id}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-gradient-to-r from-white to-slate-50 px-3 py-3"
                  >
                    <span className="min-w-0 flex-1 truncate text-sm font-medium text-slate-900">
                      {player.name}
                    </span>
                    <div className="flex gap-2">
                      <button
                        onClick={() => toggleTeam(player, "A")}
                        className={`min-w-11 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                          inA
                            ? "border-emerald-600 bg-emerald-600 text-white"
                            : "border-slate-300 bg-white text-slate-700"
                        }`}
                      >
                        {create.teamA ? create.teamA.slice(0, 1).toUpperCase() : "A"}
                      </button>
                      <button
                        onClick={() => toggleTeam(player, "B")}
                        className={`min-w-11 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                          inB
                            ? "border-blue-600 bg-blue-600 text-white"
                            : "border-slate-300 bg-white text-slate-700"
                        }`}
                      >
                        {create.teamB ? create.teamB.slice(0, 1).toUpperCase() : "B"}
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </section>
      </div>

      {/* ── Fixed bottom action bar ──────────────────────────────────────── */}
      <div className="fixed inset-x-0 bottom-0 border-t border-slate-200 bg-white/95 px-3 py-3 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3">
          <div className="min-w-0 text-sm text-slate-600">
            <div className="truncate font-medium text-slate-900">
              {create.teamA || "Team A"} {create.playersA.length} &nbsp;|&nbsp;{" "}
              {create.teamB || "Team B"} {create.playersB.length}
            </div>
            <div>
              {canContinue
                ? "Teams ready — proceed to toss"
                : "Pick at least 2 players per team"}
            </div>
          </div>

          <button
            onClick={() => router.push("/match/create/start")}
            disabled={!canContinue}
            className="flex h-11 items-center gap-2 rounded-2xl bg-slate-950 px-5 text-sm font-medium text-white disabled:opacity-50"
          >
            Continue
            <ArrowRight className="size-4" />
          </button>
        </div>
      </div>
    </div>
  )
}
