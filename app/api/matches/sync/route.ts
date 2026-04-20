import { NextResponse } from "next/server"
import { db } from "@/lib/db"
import { MatchState } from "@/lib/types"
import { getInningsRecords, getInningsScorecard } from "@/lib/match-summary"

export async function POST(req: Request) {
  try {
    const match: MatchState = await req.json()

    if (!match.id || match.status !== "completed") {
      return NextResponse.json({ error: "Invalid match state" }, { status: 400 })
    }

    // Check if match already exists to prevent duplicate syncs
    const existing = await db.match.findUnique({
      where: { id: match.id },
    })

    if (existing) {
      return NextResponse.json({ success: true, message: "Already synced" }, { status: 200 })
    }

    // Combine all players
    const allPlayers = [...match.playersA, ...match.playersB]

    // 1. Upsert all players (Outside Transaction to prevent timeouts/deadlocks)
    await Promise.all(
      allPlayers.map((player) =>
        db.player.upsert({
          where: { id: player.id },
          create: { id: player.id, name: player.name },
          update: { name: player.name },
        })
      )
    )

    await db.$transaction(async (tx) => {
      // 0. Ensure Series exists if seriesId is present
      if (match.seriesId) {
        await tx.series.upsert({
          where: { id: match.seriesId },
          create: { id: match.seriesId, name: "Local Match Series" },
          update: {},
        })
      }

      // 2. Create Match
      await tx.match.create({
        data: {
          id: match.id,
          teamA: match.teamA,
          teamB: match.teamB,
          overs: match.oversPerInnings,
          status: "completed",
          seriesId: match.seriesId || undefined
        },
      })

      // 3. Create MatchPlayers
      const matchPlayers = [
        ...match.playersA.map((p) => ({ matchId: match.id, playerId: p.id, team: "A" })),
        ...match.playersB.map((p) => ({ matchId: match.id, playerId: p.id, team: "B" })),
      ]

      await tx.matchPlayer.createMany({
        data: matchPlayers,
      })

      // 4. Process Innings
      const inningsRecords = getInningsRecords(match)

      for (const record of inningsRecords) {
        // Create Innings
        const dbInnings = await tx.innings.create({
          data: {
            matchId: match.id,
            battingTeam: record.battingTeam,
            totalRuns: record.score,
            wickets: record.wickets,
            overs: record.overs,
            balls: record.balls,
          },
        })

        // Create Ball events
        const ballsToInsert = record.events.map((event, index) => ({
          inningsId: dbInnings.id,
          overNumber: event.overNumber ?? Math.floor(index / 6) + 1,
          ballNumber: index + 1,
          runs: event.runs,
          extraType: event.extraType,
          isWicket: event.isWicket ?? false,
          wicketType: event.wicketType,
          strikerId: event.facedById,
          bowlerId: event.bowledById,
        }))

        if (ballsToInsert.length > 0) {
          await tx.ball.createMany({ data: ballsToInsert })
        }

        // Extract Stats using match-summary logic
        const scorecard = getInningsScorecard(match, record)

        // Batting Innings
        const refinedBattingData = scorecard.batting.map((entry) => ({
          matchId: match.id,
          playerId: entry.player.id,
          inningsId: dbInnings.id,
          runs: entry.runs,
          balls: entry.balls,
          fours: entry.fours,
          sixes: entry.sixes,
          isOut: entry.dismissal !== "not out" && entry.dismissal !== "DNB",
          dismissalText: entry.dismissal,
        }))

        if (refinedBattingData.length > 0) {
          await tx.battingInnings.createMany({ data: refinedBattingData })
        }

        // Bowling Innings
        const bowlingData = scorecard.bowling.map((entry) => ({
          matchId: match.id,
          playerId: entry.player.id,
          inningsId: dbInnings.id,
          balls: entry.balls, // Total legal balls
          runs: entry.runs,
          wickets: entry.wickets,
          maidens: 0, // Not tracked in basic stats presently
          bestBowlingWickets: entry.wickets,
          bestBowlingRuns: entry.runs,
        }))

        if (bowlingData.length > 0) {
          await tx.bowlingInnings.createMany({ data: bowlingData })
        }
      }
    }, {
      maxWait: 10000,
      timeout: 20000,
    })

    return NextResponse.json({ success: true }, { status: 201 })
  } catch (error) {
    console.error("Match sync error:", error)
    return NextResponse.json(
      { error: "Failed to sync match" },
      { status: 500 }
    )
  }
}
