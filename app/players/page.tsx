"use client"

import { useEffect, useState } from "react"

export default function PlayersPage() {
  const [players, setPlayers] = useState<any[]>([])
  const [name, setName] = useState("")

  const fetchPlayers = async () => {
    const res = await fetch("/api/players")
    const data = await res.json()
    setPlayers(data)
  }

  const addPlayer = async () => {
    if (!name.trim()) return

    await fetch("/api/players", {
      method: "POST",
      body: JSON.stringify({ name }),
    })

    setName("")
    fetchPlayers()
  }

  useEffect(() => {
    fetchPlayers()
  }, [])

  return (
    <div className="p-2 space-y-3">

      {/* Add Player */}
      <div className="flex gap-2">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Enter player name"
          className="border p-2 w-full"
        />
        <button onClick={addPlayer} className="border px-3">
          Add
        </button>
      </div>

      {/* Players List */}
      <div className="space-y-1">
        {players.map((p) => (
          <div key={p.id} className="border p-2">
            {p.name}
          </div>
        ))}
      </div>
    </div>
  )
}