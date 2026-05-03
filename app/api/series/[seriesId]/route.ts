import { NextResponse } from "next/server"
import { db } from "@/lib/db"
import { BALLS_PER_OVER } from "@/lib/match-engine"

export const dynamic = "force-dynamic"

export async function GET(
  req: Request,
  { params }: { params: Promise<{ seriesId: string }> }
) {
  const { seriesId } = await params

  try {
    const matches = await db.match.findMany({
      where: { seriesId, status: "completed" },
      orderBy: { createdAt: "asc" },
      include: {
        innings: {
          select: { battingTeam: true, totalRuns: true, wickets: true }
        },
        battingInnings: {
          include: { player: { select: { id: true, name: true } } }
        },
        bowlingInnings: {
          include: { player: { select: { id: true, name: true } } }
        }
      }
    })

    if (!matches || matches.length === 0) {
      return NextResponse.json({ matches: [], stats: { mostRuns: [], mostWickets: [], mostSixes: [] } })
    }

    const summaries = matches.map(match => {
      const teamAInnings = match.innings.find((i) => i.battingTeam === "A")
      const teamBInnings = match.innings.find((i) => i.battingTeam === "B")
      
      let winner = null
      if (teamAInnings && teamBInnings) {
        if (teamAInnings.totalRuns > teamBInnings.totalRuns) winner = "A"
        else if (teamBInnings.totalRuns > teamAInnings.totalRuns) winner = "B"
      }
      
      let teamAScore = teamAInnings ? `${teamAInnings.totalRuns}/${teamAInnings.wickets}` : "-/-"
      let teamBScore = teamBInnings ? `${teamBInnings.totalRuns}/${teamBInnings.wickets}` : "-/-"
      
      let headline = "Completed match"
      let resultText = "Completed match"
      
      if (teamAInnings && teamBInnings) {
        const firstInnings = match.innings[0]
        const secondInnings = match.innings[1]
        
        if (!winner) {
          headline = "Match tied"
        } else if (winner === secondInnings?.battingTeam) {
           // Won by chasing
           headline = `${winner === "A" ? match.teamA : match.teamB} won` // we don't have exact players to calculate wickets remaining
        } else {
           // Won by defending
           const runsMargin = Math.max(firstInnings.totalRuns - secondInnings.totalRuns, 0)
           headline = `${winner === "A" ? match.teamA : match.teamB} won by ${runsMargin} runs`
        }
        
        const scoreline = `${match.teamA} ${teamAScore} - ${match.teamB} ${teamBScore}`
        if (!winner) resultText = `Match tied - ${scoreline}`
        else resultText = `${winner === "A" ? match.teamA : match.teamB} won - ${scoreline}`
      }
      
      return {
        id: match.id,
        teamA: match.teamA,
        teamB: match.teamB,
        teamAScore,
        teamBScore,
        headline,
        oversPerInnings: match.overs,
        resultText,
        createdAt: match.createdAt.toISOString()
      }
    })

    const battingStats = new Map()
    const bowlingStats = new Map()
    const matchCounts = new Map()

    matches.forEach(match => {
      const matchPlayers = new Set()

      match.battingInnings.forEach(b => {
        const pId = b.player.id
        matchPlayers.add(pId)
        if (!battingStats.has(pId)) battingStats.set(pId, { player: b.player, runs: 0, balls: 0, sixes: 0 })
        const st = battingStats.get(pId)
        st.runs += b.runs
        st.balls += b.balls
        st.sixes += b.sixes
      })

      match.bowlingInnings.forEach(b => {
        const pId = b.player.id
        matchPlayers.add(pId)
        if (!bowlingStats.has(pId)) bowlingStats.set(pId, { player: b.player, balls: 0, runs: 0, wickets: 0 })
        const st = bowlingStats.get(pId)
        st.runs += b.runs
        st.balls += b.balls
        st.wickets += b.wickets
      })

      matchPlayers.forEach(pId => {
        matchCounts.set(pId, (matchCounts.get(pId) || 0) + 1)
      })
    })

    const mostRuns = Array.from(battingStats.values())
      .map(st => ({ ...st, matches: matchCounts.get(st.player.id) || 0 }))
      .sort((a, b) => b.runs - a.runs)
      .slice(0, 5)

    const mostSixes = Array.from(battingStats.values())
      .filter(st => st.sixes > 0)
      .map(st => ({ ...st, matches: matchCounts.get(st.player.id) || 0 }))
      .sort((a, b) => b.sixes - a.sixes)
      .slice(0, 5)

    const mostWickets = Array.from(bowlingStats.values())
      .map(st => ({ ...st, matches: matchCounts.get(st.player.id) || 0 }))
      .sort((a, b) => {
        if (b.wickets !== a.wickets) return b.wickets - a.wickets
        const econA = a.balls > 0 ? a.runs / a.balls : a.runs
        const econB = b.balls > 0 ? b.runs / b.balls : b.runs
        return econA - econB
      })
      .slice(0, 5)

    return NextResponse.json({
      matches: summaries,
      stats: { mostRuns, mostWickets, mostSixes }
    })
  } catch (error) {
    console.error("Series fetch error:", error)
    return NextResponse.json({ error: "Failed to load series details" }, { status: 500 })
  }
}
