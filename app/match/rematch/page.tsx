"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useCreateMatchStore } from "@/store/createMatchStore"
import { useMatchStore } from "@/store/matchStore"
import { Player } from "@/lib/types"

export default function RematchPage() {
  const router = useRouter()
  const create = useCreateMatchStore()
  const { match, hydrated, hydrateMatch } = useMatchStore()

  const [players, setPlayersList] = useState<Player[]>([])
  const [name, setName] = useState("")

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
      const res = await fetch("/api/players")
      const data = await res.json()
      setPlayersList(data)
    }

    fetchPlayers()
  }, [])

  const addPlayer = async () => {
    if (!name.trim()) {
      return
    }

    const res = await fetch("/api/players", {
      method: "POST",
      body: JSON.stringify({ name }),
    })

    const newPlayer = await res.json()
    setPlayersList((current) => [...current, newPlayer])
    setName("")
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

  const proceedToStart = () => {
    router.push("/match/create/start")
  }

  if (!hydrated) {
    return <div className="p-4">Loading rematch setup...</div>
  }

  if (!match && create.playersA.length === 0 && create.playersB.length === 0) {
    return <div className="p-4">No finished match available for rematch.</div>
  }

  if (match && match.status !== "completed") {
    return <div className="p-4">Finish the current match before starting a rematch.</div>
  }

  return (
    <div className="space-y-4 p-3">
      <div>
        <h1 className="text-lg font-semibold">Rematch setup</h1>
        <p className="text-sm text-slate-500">
          Same series, same base setup, fully editable before you start again.
        </p>
      </div>

      <div className="space-y-3 rounded-2xl border p-4">
        <input
          placeholder="Team A"
          value={create.teamA}
          onChange={(event) => create.setConfig({ teamA: event.target.value })}
          className="w-full rounded-xl border px-3 py-2"
        />

        <input
          placeholder="Team B"
          value={create.teamB}
          onChange={(event) => create.setConfig({ teamB: event.target.value })}
          className="w-full rounded-xl border px-3 py-2"
        />

        <div className="flex items-center gap-2">
          <span className="text-sm">Overs</span>
          <input
            type="number"
            value={create.overs}
            onChange={(event) =>
              create.setConfig({ overs: Number(event.target.value) || 0 })
            }
            className="w-24 rounded-xl border px-3 py-2"
          />
        </div>

        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={create.wideExtra}
            onChange={(event) =>
              create.setConfig({ wideExtra: event.target.checked })
            }
          />
          Wide gives extra run
        </label>

        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={create.noBallExtra}
            onChange={(event) =>
              create.setConfig({ noBallExtra: event.target.checked })
            }
          />
          No ball gives extra run
        </label>
      </div>

      <div className="space-y-3 rounded-2xl border p-4">
        <div className="text-sm font-semibold">Players</div>

        <div className="flex gap-2">
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Add player"
            className="w-full rounded-xl border px-3 py-2"
          />
          <button onClick={addPlayer} className="rounded-xl border px-3">
            Add
          </button>
        </div>

        <div className="space-y-2">
          {players.map((player) => {
            const inA = create.playersA.some((entry) => entry.id === player.id)
            const inB = create.playersB.some((entry) => entry.id === player.id)

            return (
              <div
                key={player.id}
                className="flex items-center justify-between rounded-xl border px-3 py-2"
              >
                <span className="text-sm">{player.name}</span>
                <div className="flex gap-2">
                  <button
                    onClick={() => toggleTeam(player, "A")}
                    className={`rounded-lg border px-3 py-1 text-xs ${
                      inA ? "bg-green-600 text-white" : ""
                    }`}
                  >
                    A
                  </button>
                  <button
                    onClick={() => toggleTeam(player, "B")}
                    className={`rounded-lg border px-3 py-1 text-xs ${
                      inB ? "bg-blue-600 text-white" : ""
                    }`}
                  >
                    B
                  </button>
                </div>
              </div>
            )
          })}
        </div>

        <div className="text-xs text-slate-500">
          Team A: {create.playersA.length} | Team B: {create.playersB.length}
        </div>
      </div>

      <button
        onClick={proceedToStart}
        disabled={create.playersA.length < 2 || create.playersB.length < 2}
        className="w-full rounded-xl border bg-slate-900 px-4 py-3 text-sm font-medium text-white disabled:opacity-50"
      >
        Proceed
      </button>
    </div>
  )
}
