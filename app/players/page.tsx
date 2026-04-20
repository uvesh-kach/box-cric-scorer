"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import {
  ArrowLeft,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Trash2,
  UserRound,
  X,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import type { Player } from "@/lib/types"

type SaveState = "idle" | "adding" | "editing" | "removing"

export default function PlayersPage() {
  const [players, setPlayers] = useState<Player[]>([])
  const [quickName, setQuickName] = useState("")
  const [editingId, setEditingId] = useState<string | null>(null)
  const [draftName, setDraftName] = useState("")
  const [isLoadingPlayers, setIsLoadingPlayers] = useState(true)
  const [activePlayerId, setActivePlayerId] = useState<string | null>(null)
  const [saveState, setSaveState] = useState<SaveState>("idle")
  const [error, setError] = useState("")

  const fetchPlayers = async () => {
    setIsLoadingPlayers(true)
    setError("")

    try {
      const res = await fetch("/api/players", { cache: "no-store" })

      if (!res.ok) {
        throw new Error("Could not load players right now.")
      }

      const data = (await res.json()) as Player[]
      setPlayers(data)
    } catch {
      setError("Could not load players right now.")
    } finally {
      setIsLoadingPlayers(false)
    }
  }

  useEffect(() => {
    fetchPlayers()
  }, [])

  const resetRowState = () => {
    setActivePlayerId(null)
    setSaveState("idle")
  }

  const filteredPlayers = quickName.trim()
    ? players.filter((p) =>
        p.name.toLowerCase().includes(quickName.trim().toLowerCase())
      )
    : players

  const addPlayer = async () => {
    const trimmedName = quickName.trim()

    if (!trimmedName) {
      setError("Enter a player name first.")
      return
    }

    setError("")
    setSaveState("adding")

    try {
      const res = await fetch("/api/players", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ name: trimmedName }),
      })

      if (!res.ok) {
        const data = (await res.json()) as { error?: string }
        throw new Error(data.error || "Could not add player.")
      }

      const newPlayer = (await res.json()) as Player
      setPlayers((current) => [newPlayer, ...current])
      setQuickName("")
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not add player.")
    } finally {
      setSaveState("idle")
    }
  }

  const startEditing = (player: Player) => {
    setError("")
    setEditingId(player.id)
    setDraftName(player.name)
  }

  const cancelEditing = () => {
    setEditingId(null)
    setDraftName("")
    resetRowState()
  }

  const savePlayer = async (playerId: string) => {
    const trimmedName = draftName.trim()

    if (!trimmedName) {
      setError("Player name cannot be empty.")
      return
    }

    setError("")
    setActivePlayerId(playerId)
    setSaveState("editing")

    try {
      const res = await fetch(`/api/players/${playerId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ name: trimmedName }),
      })

      if (!res.ok) {
        const data = (await res.json()) as { error?: string }
        throw new Error(data.error || "Could not update player.")
      }

      const updatedPlayer = (await res.json()) as Player
      setPlayers((current) =>
        current.map((player) =>
          player.id === playerId ? updatedPlayer : player
        )
      )
      setEditingId(null)
      setDraftName("")
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update player.")
    } finally {
      resetRowState()
    }
  }

  const removePlayer = async (playerId: string) => {
    setError("")
    setActivePlayerId(playerId)
    setSaveState("removing")

    try {
      const res = await fetch(`/api/players/${playerId}`, {
        method: "DELETE",
      })

      if (!res.ok) {
        const data = (await res.json()) as { error?: string }
        throw new Error(data.error || "Could not remove player.")
      }

      setPlayers((current) => current.filter((player) => player.id !== playerId))

      if (editingId === playerId) {
        setEditingId(null)
        setDraftName("")
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not remove player.")
    } finally {
      resetRowState()
    }
  }

  const isAdding = saveState === "adding"
  const isMutating = saveState !== "idle"

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,#fef3c7,transparent_30%),linear-gradient(180deg,#fff7ed_0%,#ffffff_55%,#f8fafc_100%)] px-3 py-4">
      <div className="mx-auto max-w-3xl space-y-4">
        <section className="overflow-hidden rounded-3xl border border-amber-200 bg-white/90 p-4 shadow-sm backdrop-blur">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="space-y-1">
              <div className="inline-flex w-fit items-center gap-2 rounded-full border border-amber-300 bg-amber-100 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-amber-900">
                <UserRound className="size-3.5" />
                Players
              </div>
             
            </div>
          </div>

          <div className="mt-4 flex  gap-2">
            <input
              value={quickName}
              onChange={(event) => setQuickName(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !isMutating) {
                  void addPlayer()
                }
              }}
              placeholder="Search or add a player"
              disabled={isMutating}
              className="h-11 w-full rounded-2xl border border-slate-300 bg-white px-4 text-sm outline-none transition focus:border-amber-500"
            />
            <Button
              onClick={() => void addPlayer()}
              disabled={isMutating}
              className="h-11 rounded-2xl bg-slate-950 px-5 text-white hover:bg-slate-800"
            >
              {isAdding ? (
                <>
                  <RefreshCw className="size-4 animate-spin" />
                </>
              ) : (
                <>
                  <Plus className="size-4" />
                </>
              )}
            </Button>
          </div>

          {error ? (
            <div className="mt-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          ) : null}
        </section>

        <section className="rounded-3xl border border-slate-200 bg-white/90 p-3 shadow-sm backdrop-blur">
          <div className="mb-3 flex items-center justify-between px-1">
            <div>
              <h2 className="text-sm font-semibold text-slate-950">Player list</h2>
            </div>
            <div className="flex items-center gap-2">
              <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-600">
                {quickName.trim() ? `${filteredPlayers.length} of ${players.length}` : `${players.length} total`}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => void fetchPlayers()}
                disabled={isLoadingPlayers}
                className="rounded-xl"
              >
                <RefreshCw className={isLoadingPlayers ? "size-4 animate-spin" : "size-4"} />
                Refresh
              </Button>
            </div>
          </div>

          {isLoadingPlayers ? (
            <div className="space-y-2">
              {Array.from({ length: 4 }, (_, index) => (
                <div
                  key={index}
                  className="h-20 animate-pulse rounded-2xl border border-slate-200 bg-slate-50"
                />
              ))}
            </div>
          ) : players.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
              No players yet. Use quick add above to create your first one.
            </div>
          ) : filteredPlayers.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
              No players found for &ldquo;{quickName.trim()}&rdquo;.
            </div>
          ) : (
            <div className="space-y-2">
              {filteredPlayers.map((player) => {
                const isEditing = editingId === player.id
                const isBusy = activePlayerId === player.id

                return (
                  <div
                    key={player.id}
                    className="rounded-2xl border border-slate-200 bg-gradient-to-r from-white to-slate-50 p-3"
                  >
                    <div className="flex gap-3  items-center justify-between">
                      <div className="min-w-0 flex-1">
                        {isEditing ? (
                          <input
                            value={draftName}
                            onChange={(event) => setDraftName(event.target.value)}
                            onKeyDown={(event) => {
                              if (event.key === "Enter" && !isMutating) {
                                void savePlayer(player.id)
                              }
                            }}
                            disabled={isMutating}
                            className="h-11 w-full rounded-xl border border-amber-300 bg-amber-50 px-3 text-sm font-medium text-slate-900 outline-none transition focus:border-amber-500"
                          />
                        ) : (
                          <div className="truncate text-base font-semibold text-slate-900">
                            {player.name}
                          </div>
                        )}
                      </div>

                      <div className="flex flex-wrap gap-2">
                        {isEditing ? (
                          <>
                            <Button
                              size="sm"
                              onClick={() => void savePlayer(player.id)}
                              disabled={isMutating}
                              className="rounded-xl bg-emerald-600 text-white hover:bg-emerald-500"
                            >
                              {isBusy && saveState === "editing" ? (
                                <>
                                  <RefreshCw className="size-4 animate-spin" />
                                </>
                              ) : (
                                <>
                                  <Save className="size-4" />
                                </>
                              )}
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={cancelEditing}
                              disabled={isMutating}
                              className="rounded-xl"
                            >
                              <X className="size-4" />
                            </Button>
                          </>
                        ) : (
                          <>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => startEditing(player)}
                              disabled={isMutating}
                              className="rounded-xl"
                            >
                              <Pencil className="size-4" />
                            </Button>
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={() => void removePlayer(player.id)}
                              disabled={isMutating}
                              className="rounded-xl"
                            >
                              {isBusy && saveState === "removing" ? (
                                <>
                                  <RefreshCw className="size-4 animate-spin" />
                                </>
                              ) : (
                                <>
                                  <Trash2 className="size-4" />
                                </>
                              )}
                            </Button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
