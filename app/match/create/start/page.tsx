"use client"

import { useCreateMatchStore } from "@/store/createMatchStore"
import { useMatchStore } from "@/store/matchStore"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { MatchState, Player } from "@/lib/types"

export default function StartMatch() {
  const router = useRouter()
  const create = useCreateMatchStore()
  const { setMatch } = useMatchStore()

  const [battingTeam, setBattingTeam] = useState<"A" | "B">("A")
  const [striker, setStriker] = useState<Player | null>(null)
  const [nonStriker, setNonStriker] = useState<Player | null>(null)
  const [bowler, setBowler] = useState<Player | null>(null)

  const battingPlayers =
    battingTeam === "A" ? create.playersA : create.playersB

  const bowlingPlayers =
    battingTeam === "A" ? create.playersB : create.playersA

  const start = () => {
    if (!striker || !nonStriker || !bowler) return

    const match: MatchState = {
      id: Date.now().toString(),
      teamA: create.teamA,
      teamB: create.teamB,
      battingTeam,
      firstInningsScore: null,
      target: null,
      oversPerInnings: create.overs,
      wideExtra: create.wideExtra,
      noBallExtra: create.noBallExtra,
      playersA: create.playersA,
      playersB: create.playersB,

      striker,
      nonStriker,
      bowler,
      battingOrder: [striker, nonStriker],
      dismissedPlayerIds: [],
      pendingBatterSlot: null,
      pendingBowlerChange: false,

      score: 0,
      wickets: 0,
      overs: 0,
      balls: 0,

      currentInnings: 1,
      events: [],
      status: "live",
    }

    setMatch(match)
    router.push("/match/live")
  }

  return (
    <div className="p-3 space-y-4">

      <h1 className="text-lg font-semibold">Match Setup</h1>

      {/* Batting Team */}
      <div>
        <div className="text-sm mb-1">First Batting Team</div>
        <div className="flex gap-2">
          <button
            onClick={() => {
              setBattingTeam("A")
              setStriker(null)
              setNonStriker(null)
              setBowler(null)
            }}
            className={`border px-3 py-1 ${
              battingTeam === "A" ? "bg-green-500 text-white" : ""
            }`}
          >
            {create.teamA}
          </button>

          <button
            onClick={() => {
              setBattingTeam("B")
              setStriker(null)
              setNonStriker(null)
              setBowler(null)
            }}
            className={`border px-3 py-1 ${
              battingTeam === "B" ? "bg-green-500 text-white" : ""
            }`}
          >
            {create.teamB}
          </button>
        </div>
      </div>

      {/* Striker */}
      <div>
        <div className="text-sm mb-1">Striker</div>
        <div className="flex flex-wrap gap-2">
          {battingPlayers.map((p) => (
            <button
              key={p.id}
              onClick={() => setStriker(p)}
              className={`border px-2 py-1 text-xs ${
                striker?.id === p.id ? "bg-green-500 text-white" : ""
              }`}
            >
              {p.name}
            </button>
          ))}
        </div>
      </div>

      {/* Non-Striker */}
      <div>
        <div className="text-sm mb-1">Non-Striker</div>
        <div className="flex flex-wrap gap-2">
          {battingPlayers
            .filter((p) => p.id !== striker?.id)
            .map((p) => (
              <button
                key={p.id}
                onClick={() => setNonStriker(p)}
                className={`border px-2 py-1 text-xs ${
                  nonStriker?.id === p.id ? "bg-green-500 text-white" : ""
                }`}
              >
                {p.name}
              </button>
            ))}
        </div>
      </div>

      {/* Bowler */}
      <div>
        <div className="text-sm mb-1">Opening Bowler</div>
        <div className="flex flex-wrap gap-2">
          {bowlingPlayers.map((p) => (
            <button
              key={p.id}
              onClick={() => setBowler(p)}
              className={`border px-2 py-1 text-xs ${
                bowler?.id === p.id ? "bg-blue-500 text-white" : ""
              }`}
            >
              {p.name}
            </button>
          ))}
        </div>
      </div>

      {/* Start */}
      <button
        disabled={!striker || !nonStriker || !bowler}
        onClick={start}
        className="border p-2 w-full disabled:opacity-50"
      >
        Start Match
      </button>
    </div>
  )
}
