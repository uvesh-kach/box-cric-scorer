"use client"

import { useMatchStore } from "@/store/matchStore"

export default function LiveMatch() {
  const { match, addBall } = useMatchStore()

  if (!match) return <div>No match</div>

  return (
    <div className="p-2 space-y-2">

      {/* Score */}
      <div className="text-xl font-bold">
        {match.score}/{match.wickets} ({match.overs}.{match.balls})
      </div>

      {/* Batsmen */}
      <div>
        <div>Striker: {match.striker.name}</div>
        <div>Non-Striker: {match.nonStriker.name}</div>
      </div>

      {/* Controls */}
      <div className="grid grid-cols-4 gap-2">
        {[0,1,2,3,4,6].map(r => (
          <button
            key={r}
            onClick={() => addBall({ runs: r })}
            className="border p-2"
          >
            {r}
          </button>
        ))}

        <button onClick={() => addBall({ runs: 0, isWicket: true })}>
          W
        </button>

        <button onClick={() => addBall({ runs: 1, extraType: "wide" })}>
          WD
        </button>
      </div>
    </div>
  )
}