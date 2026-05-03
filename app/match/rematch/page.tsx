"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { ArrowRight, Plus, RefreshCw, RotateCcw } from "lucide-react"

import { TeamRosterCard } from "@/components/team-roster-card"
import { Player } from "@/lib/types"
import { useCreateMatchStore } from "@/store/createMatchStore"
import { useMatchStore } from "@/store/matchStore"

export default function RematchPage() {
  const router = useRouter()
  const create = useCreateMatchStore()
  const { match, hydrated, hydrateMatch } = useMatchStore()

  const [players, setPlayersList] = useState<Player[]>([])
  const [name, setName] = useState("")
  const [isAdding, setIsAdding] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [addError, setAddError] = useState("")

  const teamALabel = create.teamA || "Team A"
  const teamBLabel = create.teamB || "Team B"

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

    void fetchPlayers()
  }, [])

  const addPlayer = async () => {
    const trimmedName = name.trim()

    if (!trimmedName) {
      return
    }

    setAddError("")
    setIsAdding(true)

    try {
      const res = await fetch("/api/players", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: trimmedName }),
      })

      if (!res.ok) {
        const data = (await res.json()) as { error?: string }
        throw new Error(data.error || "Could not add player.")
      }

      const newPlayer = (await res.json()) as Player
      setPlayersList((current) => [newPlayer, ...current])
      setName("")
    } catch (err) {
      setAddError(err instanceof Error ? err.message : "Could not add player.")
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

  const filteredPlayers = name.trim()
    ? players.filter((p) =>
        p.name.toLowerCase().includes(name.trim().toLowerCase())
      )
    : players

  if (!hydrated) {
    return (
      <div className="min-h-screen bg-[radial-gradient(circle_at_top,#fde68a,transparent_26%),linear-gradient(180deg,#fff7ed_0%,#ffffff_45%,#f8fafc_100%)] px-3 py-4">
        <div className="mx-auto max-w-3xl space-y-4">
          <div className="animate-pulse rounded-[28px] border border-amber-200 bg-white/90 p-4 shadow-sm backdrop-blur">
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
              type="button"
              onClick={() => router.push("/")}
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
      <div className="mx-auto max-w-3xl space-y-3">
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
          </div>
        </section>

        <section className="space-y-3 rounded-[28px] border border-slate-200 bg-white/90 p-4 shadow-sm backdrop-blur">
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

        <section className="rounded-[24px] border border-slate-200 bg-white/90 p-3 shadow-sm backdrop-blur">
          <div className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
            Selected Players
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            <TeamRosterCard
              teamName={teamALabel}
              teamKey="A"
              players={create.playersA}
              tone="emerald"
            />
            <TeamRosterCard
              teamName={teamBLabel}
              teamKey="B"
              players={create.playersB}
              tone="blue"
            />
          </div>
        </section>

        <section className="rounded-[24px] border border-slate-200 bg-white/90 p-3 shadow-sm backdrop-blur">
          <div className="flex gap-2">
            <input
              value={name}
              onChange={(e) => {
                setName(e.target.value)
                setAddError("")
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !isAdding) {
                  void addPlayer()
                }
              }}
              placeholder="Search or add a player"
              className="h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm outline-none transition focus:border-amber-500"
            />
            <button
              type="button"
              onClick={() => void addPlayer()}
              disabled={isAdding}
              className="h-10 rounded-xl bg-slate-950 px-3 text-white disabled:opacity-60"
            >
              {isAdding ? (
                <RefreshCw className="size-4 animate-spin" />
              ) : (
                <Plus className="size-4" />
              )}
            </button>
          </div>
          {addError ? (
            <div className="mt-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {addError}
            </div>
          ) : null}
        </section>

        <section className="rounded-[24px] border border-slate-200 bg-white/90 p-3 shadow-sm backdrop-blur">
          <div className="mb-2 flex items-center justify-between gap-3 px-1">
            <div className="text-sm font-semibold text-slate-950">Available players</div>
            <div className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-600">
              {name.trim() ? `${filteredPlayers.length} of ${players.length}` : `${players.length} total`}
            </div>
          </div>

          {isLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 6 }, (_, i) => (
                <div
                  key={i}
                  className="h-12 animate-pulse rounded-xl border border-slate-200 bg-slate-50"
                />
              ))}
            </div>
          ) : players.length === 0 ? (
            <div className="py-6 text-center text-sm text-slate-400">
              No players yet. Add one above.
            </div>
          ) : filteredPlayers.length === 0 ? (
            <div className="py-6 text-center text-sm text-slate-400">
              No players found for &ldquo;{name.trim()}&rdquo;.
            </div>
          ) : (
            <div className="space-y-2">
              {filteredPlayers.map((player) => {
                const inA = create.playersA.some((entry) => entry.id === player.id)
                const inB = create.playersB.some((entry) => entry.id === player.id)

                return (
                  <div
                    key={player.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-3 py-2.5"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-medium text-slate-900">
                        {player.name}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => toggleTeam(player, "A")}
                        className={`min-w-10 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                          inA
                            ? "border-emerald-600 bg-emerald-600 text-white"
                            : "border-slate-300 bg-white text-slate-700"
                        }`}
                      >
                        {create.teamA ? create.teamA.slice(0, 1).toUpperCase() : "A"}
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleTeam(player, "B")}
                        className={`min-w-10 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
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

      <div className="fixed inset-x-0 bottom-0 border-t border-slate-200 bg-white/95 px-3 py-3 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3">
          <div className="min-w-0 text-sm text-slate-600">
            <div className="truncate font-medium text-slate-900">
              {teamALabel} {create.playersA.length} | {teamBLabel} {create.playersB.length}
            </div>
            <div>{canContinue ? "Teams ready for toss" : "Pick at least 2 players per team"}</div>
          </div>

          <button
            type="button"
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
