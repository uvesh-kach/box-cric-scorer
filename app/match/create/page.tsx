"use client"

import { useRouter } from "next/navigation"
import { useCreateMatchStore } from "@/store/createMatchStore"

export default function CreateMatch() {
  const router = useRouter()
  const { teamA, teamB, overs, wideExtra, noBallExtra, setConfig } =
    useCreateMatchStore()

  return (
    <div className="p-3 space-y-3">

      <h1 className="text-lg font-semibold">Create Match</h1>

      {/* Teams */}
      <input
        placeholder="Team A"
        value={teamA}
        onChange={(e) => setConfig({ teamA: e.target.value })}
        className="border p-2 w-full"
      />

      <input
        placeholder="Team B"
        value={teamB}
        onChange={(e) => setConfig({ teamB: e.target.value })}
        className="border p-2 w-full"
      />

      {/* Overs */}
      <div className="flex items-center gap-2">
        <span className="text-sm">Overs</span>
        <input
          type="number"
          value={overs}
          onChange={(e) => setConfig({ overs: Number(e.target.value) })}
          className="border p-1 w-20"
        />
      </div>

      {/* Rules */}
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={wideExtra}
          onChange={(e) => setConfig({ wideExtra: e.target.checked })}
        />
        Wide gives extra run
      </label>

      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={noBallExtra}
          onChange={(e) => setConfig({ noBallExtra: e.target.checked })}
        />
        No ball gives extra run
      </label>

      <button
        onClick={() => router.push("/match/create/players")}
        className="border p-2 w-full"
      >
        Next
      </button>
    </div>
  )
}