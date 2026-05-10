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
  Save,
} from "lucide-react"

import { TeamRosterCard } from "@/components/team-roster-card"
import { Button } from "@/components/ui/button"
import { Player } from "@/lib/types"
import { useCreateMatchStore } from "@/store/createMatchStore"
import { useToast } from "@/components/ToastProvider"

export default function PlayerSelect() {
  const router = useRouter()
  const {
    seriesId,
    teamA,
    teamB,
    overs,
    wideExtra,
    noBallExtra,
    playersA,
    playersB,
    setPlayers,
  } = useCreateMatchStore()

  const [players, setPlayersList] = useState<Player[]>([])
  const [teamAPlayers, setTeamA] = useState<Player[]>(playersA)
  const [teamBPlayers, setTeamB] = useState<Player[]>(playersB)
  const [name, setName] = useState("")
  const [isLoading, setIsLoading] = useState(true)
  const [isAdding, setIsAdding] = useState(false)
  const { errorToast, toast } = useToast()

  const teamALabel = teamA || "Team A"
  const teamBLabel = teamB || "Team B"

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

      if (!res.ok) {
        const data = (await res.json()) as { error?: string }
        throw new Error(data.error || "Could not add player.")
      }

      const newPlayer = (await res.json()) as Player
      setPlayersList((current) => [newPlayer, ...current])
      setName("")
    } catch (err) {
      errorToast(err instanceof Error ? err.message : "Could not add player.")
    } finally {
      setIsAdding(false)
    }
  }

  useEffect(() => {
    void fetchPlayers()
  }, [])

  const toggleTeam = (player: Player, team: "A" | "B") => {
    const nextA = teamAPlayers.filter((entry) => entry.id !== player.id)
    const nextB = teamBPlayers.filter((entry) => entry.id !== player.id)

    if (team === "A") {
      if (teamAPlayers.some((entry) => entry.id === player.id)) {
        setTeamA(nextA)
        setTeamB(nextB)
        return
      }

      setTeamA([...nextA, player])
      setTeamB(nextB)
      return
    }

    if (teamBPlayers.some((entry) => entry.id === player.id)) {
      setTeamA(nextA)
      setTeamB(nextB)
      return
    }

    setTeamA(nextA)
    setTeamB([...nextB, player])
  }

  const handleSaveMatch = () => {
    const savedMatch = {
      seriesId,
      teamA,
      teamB,
      overs,
      wideExtra,
      noBallExtra,
      playersA: teamAPlayers,
      playersB: teamBPlayers,
    }
    localStorage.setItem("saved_match", JSON.stringify(savedMatch))
    toast("Match details saved locally!", "success")
  }

  const canContinue = teamAPlayers.length >= 2 && teamBPlayers.length >= 2

  const filteredPlayers = name.trim()
    ? players.filter((p) =>
        p.name.toLowerCase().includes(name.trim().toLowerCase())
      )
    : players

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,#fde68a,transparent_26%),linear-gradient(180deg,#fff7ed_0%,#ffffff_45%,#f8fafc_100%)] px-3 py-4 pb-28">
      <div className="mx-auto max-w-3xl space-y-3">
        <section className="rounded-[28px] border border-amber-200 bg-white/90 p-4 shadow-sm backdrop-blur">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="space-y-2">
              <Button asChild variant="outline" size="sm" className="mr-2 rounded-xl">
                <Link href="/match/create">
                  <ArrowLeft className="size-4" />
                </Link>
              </Button>

              <div className="inline-flex items-center gap-2 rounded-full border border-amber-300 bg-amber-100 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.22em] text-amber-900">
                <Users className="size-3.5" />
                Select Players
              </div>
            </div>

            {/* <div className="grid grid-cols-2 gap-2 text-sm">
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3">
                <div className="truncate font-semibold text-emerald-900">
                  {teamA ? `${teamA} (A)` : "Team A"}
                </div>
                <div className="mt-1 text-2xl font-semibold text-emerald-700">
                  {teamAPlayers.length}
                </div>
              </div>
              <div className="rounded-2xl border border-blue-200 bg-blue-50 px-4 py-3">
                <div className="truncate font-semibold text-blue-900">
                  {teamB ? `${teamB} (B)` : "Team B"}
                </div>
                <div className="mt-1 text-2xl font-semibold text-blue-700">
                  {teamBPlayers.length}
                </div>
              </div>
            </div> */}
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
              players={teamAPlayers}
              tone="emerald"
            />
            <TeamRosterCard
              teamName={teamBLabel}
              teamKey="B"
              players={teamBPlayers}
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
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !isAdding) {
                  void addPlayer()
                }
              }}
              placeholder="Search or add a player"
              className="h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm outline-none transition focus:border-amber-500"
            />
            <Button
              onClick={() => void addPlayer()}
              disabled={isAdding}
              className="h-10 rounded-xl bg-slate-950 px-3 text-white hover:bg-slate-800"
            >
              {isAdding ? (
                <RefreshCw className="size-4 animate-spin" />
              ) : (
                <Plus className="size-4" />
              )}
            </Button>
            <Button
              variant="outline"
              onClick={() => void fetchPlayers()}
              disabled={isLoading}
              className="h-10 rounded-xl px-3"
            >
              <RefreshCw className={isLoading ? "size-4 animate-spin" : "size-4"} />
            </Button>
          </div>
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
              {Array.from({ length: 6 }, (_, index) => (
                <div
                  key={index}
                  className="h-12 animate-pulse rounded-xl border border-slate-200 bg-slate-50"
                />
              ))}
            </div>
          ) : players.length === 0 ? (
            <div className="py-6 text-center text-sm text-slate-400">
              No players yet. Add one above to start selecting teams.
            </div>
          ) : filteredPlayers.length === 0 ? (
            <div className="py-6 text-center text-sm text-slate-400">
              No players found for &ldquo;{name.trim()}&rdquo;.
            </div>
          ) : (
            <div className="space-y-2">
              {filteredPlayers.map((player) => {
                const inA = teamAPlayers.some((entry) => entry.id === player.id)
                const inB = teamBPlayers.some((entry) => entry.id === player.id)
                const assignmentLabel = inA
                  ? `${teamALabel} selected`
                  : inB
                    ? `${teamBLabel} selected`
                    : null

                return (
                  <div
                    key={player.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-3 py-2.5"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-medium text-slate-900">
                        {player.name}
                      </div>
                      {/* {assignmentLabel ? (
                        <div className="mt-0.5 text-[11px] font-medium text-slate-500">
                          {assignmentLabel}
                        </div>
                      ) : null} */}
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
                        A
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
              {teamALabel} {teamAPlayers.length} | {teamBLabel} {teamBPlayers.length}
            </div>
            <div>{canContinue ? "Teams ready for toss setup" : "Pick at least 2 players per team"}</div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              disabled={!canContinue}
              onClick={handleSaveMatch}
              className="h-11 rounded-2xl px-4 border-slate-300 text-slate-700 hover:bg-slate-50"
            >
              <Save className="size-4 mr-1.5" />
              Save
            </Button>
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
              <ArrowRight className="size-4 ml-1.5" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
