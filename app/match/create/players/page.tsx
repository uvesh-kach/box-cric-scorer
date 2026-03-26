"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import {
  ArrowLeft,
  ArrowRight,
  Plus,
  RefreshCw,
  Users,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { useCreateMatchStore } from "@/store/createMatchStore"

type Player = {
  id: string
  name: string
}

export default function PlayerSelect() {
  const router = useRouter()
  const { teamA, teamB, setPlayers } = useCreateMatchStore()

  const [players, setPlayersList] = useState<Player[]>([])
  const [teamAPlayers, setTeamA] = useState<Player[]>([])
  const [teamBPlayers, setTeamB] = useState<Player[]>([])
  const [name, setName] = useState("")
  const [isLoading, setIsLoading] = useState(true)
  const [isAdding, setIsAdding] = useState(false)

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

  const addPlayer = async () => {
    const trimmedName = name.trim()

    if (!trimmedName) {
      return
    }

    setIsAdding(true)

    try {
      const res = await fetch("/api/players", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ name: trimmedName }),
      })

      const newPlayer = (await res.json()) as Player
      setPlayersList((current) => [newPlayer, ...current])
      setName("")
    } finally {
      setIsAdding(false)
    }
  }

  useEffect(() => {
    fetchPlayers()
  }, [])

  const toggleTeam = (player: Player, team: "A" | "B") => {
    const newA = teamAPlayers.filter((p) => p.id !== player.id)
    const newB = teamBPlayers.filter((p) => p.id !== player.id)

    if (team === "A") {
      if (teamAPlayers.find((p) => p.id === player.id)) {
        setTeamA(newA)
        setTeamB(newB)
        return
      }

      setTeamA([...newA, player])
      setTeamB(newB)
      return
    }

    if (teamBPlayers.find((p) => p.id === player.id)) {
      setTeamA(newA)
      setTeamB(newB)
      return
    }

    setTeamA(newA)
    setTeamB([...newB, player])
  }

  const canContinue = teamAPlayers.length >= 2 && teamBPlayers.length >= 2

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,#fde68a,transparent_26%),linear-gradient(180deg,#fff7ed_0%,#ffffff_45%,#f8fafc_100%)] px-3 py-4 pb-28">
      <div className="mx-auto max-w-3xl space-y-4">
        <section className="rounded-[28px] border border-amber-200 bg-white/90 p-4 shadow-sm backdrop-blur">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="space-y-2">
              <Button asChild variant="outline" size="sm" className="rounded-xl">
                <Link href="/match/create">
                  <ArrowLeft className="size-4" />
                  Match
                </Link>
              </Button>

              <div className="inline-flex items-center gap-2 rounded-full border border-amber-300 bg-amber-100 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.22em] text-amber-900">
                <Users className="size-3.5" />
                Select Players
              </div>

              <div>
                <h1 className="text-2xl font-semibold tracking-tight text-slate-950">
                  Build both teams quickly
                </h1>
                <p className="mt-1 text-sm text-slate-600">
                  Add by name, then tap `A` or `B`. One tap moves a player across teams.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 text-sm">
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3">
                <div className="truncate font-semibold text-emerald-900">
                  {teamA || "Team A"}
                </div>
                <div className="mt-1 text-2xl font-semibold text-emerald-700">
                  {teamAPlayers.length}
                </div>
              </div>
              <div className="rounded-2xl border border-blue-200 bg-blue-50 px-4 py-3">
                <div className="truncate font-semibold text-blue-900">
                  {teamB || "Team B"}
                </div>
                <div className="mt-1 text-2xl font-semibold text-blue-700">
                  {teamBPlayers.length}
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="rounded-[28px] border border-slate-200 bg-white/90 p-4 shadow-sm backdrop-blur">
          <div className="flex gap-2">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !isAdding) {
                  void addPlayer()
                }
              }}
              placeholder="Quick add player"
              className="h-11 w-full rounded-2xl border border-slate-300 bg-white px-4 text-sm outline-none transition focus:border-amber-500"
            />
            <Button
              onClick={() => void addPlayer()}
              disabled={isAdding}
              className="h-11 rounded-2xl bg-slate-950 px-4 text-white hover:bg-slate-800"
            >
              {isAdding ? <RefreshCw className="size-4 animate-spin" /> : <Plus className="size-4" />}
            </Button>
            <Button
              variant="outline"
              onClick={() => void fetchPlayers()}
              disabled={isLoading}
              className="h-11 rounded-2xl px-4"
            >
              <RefreshCw className={isLoading ? "size-4 animate-spin" : "size-4"} />
            </Button>
          </div>
        </section>

        <section className="rounded-[28px] border border-slate-200 bg-white/90 p-3 shadow-sm backdrop-blur">
          {isLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 6 }, (_, index) => (
                <div
                  key={index}
                  className="h-14 animate-pulse rounded-2xl border border-slate-200 bg-slate-50"
                />
              ))}
            </div>
          ) : (
            <div className="space-y-2">
              {players.map((p) => {
                const inA = teamAPlayers.some((t) => t.id === p.id)
                const inB = teamBPlayers.some((t) => t.id === p.id)

                return (
                  <div
                    key={p.id}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-gradient-to-r from-white to-slate-50 px-3 py-3"
                  >
                    <span className="min-w-0 flex-1 truncate text-sm font-medium text-slate-900">
                      {p.name}
                    </span>

                    <div className="flex gap-2">
                      <button
                        onClick={() => toggleTeam(p, "A")}
                        className={`min-w-11 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                          inA
                            ? "border-emerald-600 bg-emerald-600 text-white"
                            : "border-slate-300 bg-white text-slate-700"
                        }`}
                      >
                        A
                      </button>

                      <button
                        onClick={() => toggleTeam(p, "B")}
                        className={`min-w-11 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                          inB
                            ? "border-blue-600 bg-blue-600 text-white"
                            : "border-slate-300 bg-white text-slate-700"
                        }`}
                      >
                        B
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
              {teamA || "Team A"} {teamAPlayers.length} | {teamB || "Team B"} {teamBPlayers.length}
            </div>
            <div>{canContinue ? "Teams ready for toss setup" : "Pick at least 2 players per team"}</div>
          </div>

          <Button
            disabled={!canContinue}
            onClick={() => {
              setPlayers("A", teamAPlayers)
              setPlayers("B", teamBPlayers)
              router.push("/match/create/start")
            }}
            className="h-11 rounded-2xl bg-slate-950 px-5 text-white hover:bg-slate-800"
          >
            Start setup
            <ArrowRight className="size-4" />
          </Button>
        </div>
      </div>
    </div>
  )
}
