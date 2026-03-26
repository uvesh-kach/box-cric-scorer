"use client"

import { useEffect } from "react"
import { BallEvent, Player } from "@/lib/types"
import { useMatchStore } from "@/store/matchStore"

export default function LiveMatch() {
  const { match, hydrated, hydrateMatch, addBall } = useMatchStore()

  useEffect(() => {
    hydrateMatch()
  }, [hydrateMatch])

  if (!hydrated) {
    return <div className="p-3">Loading match...</div>
  }

  if (!match) return <div className="p-3">No active match</div>

  const scoreText = `${match.score}/${match.wickets}`
  const overText = `${match.overs}.${match.balls}`

  const addRun = (runs: number) => {
    addBall({ runs })
  }

  const addWide = () => {
    addBall({ runs: 0, extraType: "wide" })
  }

  const addNoBall = () => {
    addBall({ runs: 0, extraType: "no-ball" })
  }

  const addWicket = () => {
    addBall({ runs: 0, isWicket: true })
  }

  const battingRows =
    match.battingOrder?.length > 0
      ? match.battingOrder
      : [match.striker, match.nonStriker]

  const batterStats = getCurrentBatterStats(
    battingRows,
    match.events,
    match.striker.id,
    match.nonStriker.id
  )
  const bowlerStats = getCurrentBowlerStats(
    match.events,
    match.bowler.id,
    match.wideExtra,
    match.noBallExtra
  )

  return (
    <div className="p-2 space-y-3">
      {/* SCORE HEADER */}
      <div className="border p-2 rounded">
        <div className="text-lg font-semibold">
          {match.teamA} vs {match.teamB}
        </div>

        <div className="text-2xl font-bold">{scoreText}</div>

        <div className="text-sm text-gray-500">Overs: {overText}</div>
      </div>

      {/* BATSMEN */}
      <div className="border p-2 rounded text-sm">
        {battingRows.map((player) => {
          const isStriker = player.id === match.striker.id
          const stats = batterStats[player.id] ?? { runs: 0, balls: 0 }

          return (
            <div key={player.id} className="flex justify-between">
              <span className={isStriker ? "font-semibold" : undefined}>
                {player.name}
                {isStriker ? " *" : ""}
              </span>
              <span className={isStriker ? "font-semibold" : undefined}>
                {stats.runs} ({stats.balls})
              </span>
            </div>
          )
        })}
      </div>

      {/* BOWLER */}
      <div className="border p-2 rounded text-sm">
        <div className="flex justify-between">
          <span className="font-semibold">{match.bowler.name}</span>
          <span className="font-semibold">
            {bowlerStats.overs} ov • {bowlerStats.runs} runs •{" "}
            {bowlerStats.wickets} wkts
          </span>
        </div>
      </div>

      {/* RUN BUTTONS */}
      <div className="grid grid-cols-4 gap-2">
        {[0, 1, 2, 3, 4, 6].map((r) => (
          <button
            key={r}
            onClick={() => addRun(r)}
            className="border p-2 font-medium"
          >
            {r}
          </button>
        ))}
      </div>

      {/* EXTRAS */}
      <div className="grid grid-cols-3 gap-2">
        <button onClick={addWide} className="border p-2 text-xs">
          Wide
        </button>

        <button onClick={addNoBall} className="border p-2 text-xs">
          No Ball
        </button>

        <button
          onClick={addWicket}
          className="border p-2 text-xs text-red-600"
        >
          Wicket
        </button>
      </div>

      {/* LAST BALLS */}
      <div className="border p-2 rounded text-xs">
        <div className="mb-1 font-medium">Last Balls</div>
        <div className="flex gap-1 flex-wrap">
          {match.events.slice(-12).map((e, i) => (
            <span key={i} className="border px-1">
              {e.isWicket
                ? "W"
                : e.extraType === "wide"
                  ? "WD"
                  : e.extraType === "no-ball"
                    ? "NB"
                    : e.runs}
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}

function getCurrentBatterStats(
  battingRows: Player[],
  events: BallEvent[],
  strikerId: string,
  nonStrikerId: string
) {
  const activeIds = new Set([strikerId, nonStrikerId])
  const stats = Object.fromEntries(
    battingRows.map((player) => [player.id, { runs: 0, balls: 0 }])
  ) as Record<string, { runs: number; balls: number }>

  for (const event of events) {
    if (!event.facedById || !activeIds.has(event.facedById)) {
      continue
    }

    stats[event.facedById].runs += event.runs

    if (!event.extraType) {
      stats[event.facedById].balls += 1
    }
  }

  return stats
}

function getCurrentBowlerStats(
  events: BallEvent[],
  bowlerId: string,
  wideExtra: boolean,
  noBallExtra: boolean
) {
  let legalBalls = 0
  let runs = 0
  let wickets = 0

  for (const event of events) {
    if (event.bowledById !== bowlerId) {
      continue
    }

    runs += event.runs

    if (event.extraType === "wide") {
      if (wideExtra) {
        runs += 1
      }
    } else if (event.extraType === "no-ball") {
      if (noBallExtra) {
        runs += 1
      }
    } else {
      legalBalls += 1
    }

    if (event.isWicket) {
      wickets += 1
    }
  }

  return {
    overs: `${Math.floor(legalBalls / 6)}.${legalBalls % 6}`,
    runs,
    wickets,
  }
}
