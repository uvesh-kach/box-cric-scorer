"use client"

import { useEffect, useState } from "react"
import { useCreateMatchStore } from "@/store/createMatchStore"
import { useRouter } from "next/navigation"

type Player = {
  id: string
  name: string
}

export default function PlayerSelect() {
  const router = useRouter()
  const { setPlayers } = useCreateMatchStore()

  const [players, setPlayersList] = useState<Player[]>([])
  const [teamA, setTeamA] = useState<Player[]>([])
  const [teamB, setTeamB] = useState<Player[]>([])
  const [name, setName] = useState("")

  const fetchPlayers = async () => {
    const res = await fetch("/api/players")
    const data = await res.json()
    setPlayersList(data)
  }

  const addPlayer = async () => {
    if (!name.trim()) return

    const res = await fetch("/api/players", {
      method: "POST",
      body: JSON.stringify({ name }),
    })

    const newPlayer = await res.json()
    setPlayersList((p) => [...p, newPlayer])
    setName("")
  }

  useEffect(() => {
    fetchPlayers()
  }, [])

  // 🧠 assign logic
  const toggleTeam = (player: Player, team: "A" | "B") => {
    // remove from both first
    let newA = teamA.filter((p) => p.id !== player.id)
    let newB = teamB.filter((p) => p.id !== player.id)

    if (team === "A") {
      // if already in A → remove
      if (teamA.find((p) => p.id === player.id)) {
        setTeamA(newA)
        setTeamB(newB)
        return
      }
      setTeamA([...newA, player])
      setTeamB(newB)
    }

    if (team === "B") {
      if (teamB.find((p) => p.id === player.id)) {
        setTeamA(newA)
        setTeamB(newB)
        return
      }
      setTeamA(newA)
      setTeamB([...newB, player])
    }
  }

  return (
    <div className="p-3 space-y-3">

      <h1 className="text-lg font-semibold">Select Players</h1>

      {/* Quick Add */}
      <div className="flex gap-2">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Add player"
          className="border p-2 w-full"
        />
        <button onClick={addPlayer} className="border px-3">
          Add
        </button>
      </div>

      {/* List */}
      <div className="space-y-2">
        {players.map((p) => {
          const inA = teamA.some((t) => t.id === p.id)
          const inB = teamB.some((t) => t.id === p.id)

          return (
            <div
              key={p.id}
              className="border p-2 flex items-center justify-between"
            >
              <span className="text-sm">{p.name}</span>

              <div className="flex gap-1">
                <button
                  onClick={() => toggleTeam(p, "A")}
                  className={`px-2 py-1 text-xs border ${
                    inA ? "bg-green-500 text-white" : ""
                  }`}
                >
                  A
                </button>

                <button
                  onClick={() => toggleTeam(p, "B")}
                  className={`px-2 py-1 text-xs border ${
                    inB ? "bg-blue-500 text-white" : ""
                  }`}
                >
                  B
                </button>
              </div>
            </div>
          )
        })}
      </div>

      {/* Summary */}
      <div className="text-xs">
        Team A: {teamA.length} | Team B: {teamB.length}
      </div>

      {/* Validation */}
      <button
        disabled={teamA.length < 2 || teamB.length < 2}
        onClick={() => {
          setPlayers("A", teamA)
          setPlayers("B", teamB)
          router.push("/match/create/start")
        }}
        className="border p-2 w-full disabled:opacity-50"
      >
        Next
      </button>
    </div>
  )
}