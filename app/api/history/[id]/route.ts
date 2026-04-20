import { NextResponse } from "next/server"
import { db } from "@/lib/db"
import type {
  HistoryBattingEntry,
  HistoryBowlingEntry,
  HistoryMatchDetail,
  HistoryMatchInningsDetail,
  HistoryPlayerOfTheMatch,
} from "@/lib/history"

export const dynamic = "force-dynamic"

type MatchDetailRecord = Awaited<ReturnType<typeof getMatchRecord>>

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const match = await getMatchRecord(id)

    if (!match || match.status !== "completed") {
      return NextResponse.json({ error: "Match not found" }, { status: 404 })
    }

    return NextResponse.json<HistoryMatchDetail>(buildHistoryMatchDetail(match))
  } catch (error) {
    console.error("History match fetch error:", error)

    return NextResponse.json(
      { error: "Failed to load match details" },
      { status: 500 }
    )
  }
}

async function getMatchRecord(id: string) {
  return db.match.findUnique({
    where: { id },
    include: {
      players: {
        select: {
          team: true,
          player: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      },
      innings: {
        select: {
          id: true,
          battingTeam: true,
          totalRuns: true,
          wickets: true,
          overs: true,
          balls: true,
          ballEvents: {
            select: {
              runs: true,
              extraType: true,
              bowlerId: true,
            },
          },
          batting: {
            include: {
              player: {
                select: {
                  id: true,
                  name: true,
                },
              },
            },
          },
          bowling: {
            include: {
              player: {
                select: {
                  id: true,
                  name: true,
                },
              },
            },
          },
        },
      },
    },
  })
}

function buildHistoryMatchDetail(match: NonNullable<MatchDetailRecord>): HistoryMatchDetail {
  return {
    id: match.id,
    seriesId: match.seriesId,
    teamA: match.teamA,
    teamB: match.teamB,
    oversPerInnings: match.overs,
    createdAt: match.createdAt.toISOString(),
    resultText: getResultText(match),
    playerOfTheMatch: getPlayerOfTheMatch(match),
    innings: match.innings
      .map((innings) => buildInningsDetail(match.teamA, match.teamB, innings))
      .sort((left, right) => {
        if (left.battingTeam === "A" && right.battingTeam === "B") {
          return -1
        }

        if (left.battingTeam === "B" && right.battingTeam === "A") {
          return 1
        }

        return 0
      }),
  }
}

function buildInningsDetail(
  teamA: string,
  teamB: string,
  innings: NonNullable<MatchDetailRecord>["innings"][number]
): HistoryMatchInningsDetail {
  return {
    inningsId: innings.id,
    battingTeam: innings.battingTeam as "A" | "B",
    teamName: innings.battingTeam === "A" ? teamA : teamB,
    bowlingTeamName: innings.battingTeam === "A" ? teamB : teamA,
    totalRuns: innings.totalRuns,
    wickets: innings.wickets,
    overs: innings.overs,
    balls: innings.balls,
    batting: innings.batting
      .map((entry) => buildBattingEntry(entry))
      .sort((left, right) => right.runs - left.runs || right.balls - left.balls),
    bowling: innings.bowling
      .map((entry) => buildBowlingEntry(entry))
      .sort((left, right) => right.wickets - left.wickets || left.runs - right.runs),
  }
}

function buildBattingEntry(
  entry: NonNullable<MatchDetailRecord>["innings"][number]["batting"][number]
): HistoryBattingEntry {
  return {
    playerId: entry.player.id,
    playerName: entry.player.name,
    runs: entry.runs,
    balls: entry.balls,
    fours: entry.fours,
    sixes: entry.sixes,
    dismissal: entry.dismissalText || (entry.isOut ? "out" : "not out"),
  }
}

function buildBowlingEntry(
  entry: NonNullable<MatchDetailRecord>["innings"][number]["bowling"][number]
): HistoryBowlingEntry {
  return {
    playerId: entry.player.id,
    playerName: entry.player.name,
    balls: entry.balls,
    runs: entry.runs,
    wickets: entry.wickets,
  }
}

function getResultText(match: NonNullable<MatchDetailRecord>) {
  const [firstInnings, secondInnings] = match.innings

  if (!firstInnings || !secondInnings) {
    return "Completed match"
  }

  const chasingTeam = secondInnings.battingTeam as "A" | "B"
  const chasingTeamName = getTeamName(match, chasingTeam)
  const defendingTeamName = getTeamName(
    match,
    chasingTeam === "A" ? "B" : "A"
  )

  if (secondInnings.totalRuns >= firstInnings.totalRuns) {
    const battingTeamPlayers = match.players.filter(
      (player) => player.team === chasingTeam
    )
    const wicketsRemaining = Math.max(
      battingTeamPlayers.length - 1 - secondInnings.wickets,
      0
    )

    return `${chasingTeamName} won by ${wicketsRemaining} wickets`
  }

  const runsMargin = Math.max(firstInnings.totalRuns - secondInnings.totalRuns, 0)

  if (runsMargin === 0) {
    return "Match tied"
  }

  return `${defendingTeamName} won by ${runsMargin} runs`
}

function getTeamName(
  match: NonNullable<MatchDetailRecord>,
  team: "A" | "B"
) {
  return team === "A" ? match.teamA : match.teamB
}

function getPlayerOfTheMatch(
  match: NonNullable<MatchDetailRecord>
): HistoryPlayerOfTheMatch | null {
  const [firstInnings, secondInnings] = match.innings

  if (!firstInnings || !secondInnings) {
    return null
  }

  const winningTeam =
    secondInnings.totalRuns >= firstInnings.totalRuns
      ? (secondInnings.battingTeam as "A" | "B")
      : (secondInnings.battingTeam === "A" ? "B" : "A")

  const playerTeams = new Map(
    match.players.map((entry) => [entry.player.id, entry.team as "A" | "B"])
  )

  const playerStats = new Map<
    string,
    {
      playerId: string
      playerName: string
      team: "A" | "B" | null
      runs: number
      wickets: number
      points: number
    }
  >()

  for (const innings of match.innings) {
    for (const entry of innings.batting) {
      const existing = playerStats.get(entry.player.id) ?? {
        playerId: entry.player.id,
        playerName: entry.player.name,
        team: playerTeams.get(entry.player.id) ?? (innings.battingTeam as "A" | "B"),
        runs: 0,
        wickets: 0,
        points: 0,
      }

      existing.runs += entry.runs
      existing.points += entry.runs + entry.fours + entry.sixes * 2
      playerStats.set(entry.player.id, existing)
    }

    for (const entry of innings.bowling) {
      const existing = playerStats.get(entry.player.id) ?? {
        playerId: entry.player.id,
        playerName: entry.player.name,
        team: playerTeams.get(entry.player.id) ?? (innings.battingTeam === "A" ? "B" : "A"),
        runs: 0,
        wickets: 0,
        points: 0,
      }

      existing.wickets += entry.wickets
      existing.points += entry.wickets * 20
      playerStats.set(entry.player.id, existing)
    }

    for (const event of innings.ballEvents) {
      if (!event.bowlerId || event.extraType || event.runs !== 0) {
        continue
      }

      const bowler = playerStats.get(event.bowlerId)

      if (!bowler) {
        continue
      }

      bowler.points += 1
    }
  }

  const stats = Array.from(playerStats.values())

  if (stats.length === 0) {
    return null
  }

  const bestWinnerRaw = Math.max(
    0,
    ...stats
      .filter((entry) => entry.team === winningTeam)
      .map((entry) => entry.points)
  )

  const WINNING_TEAM_BONUS = 30
  const EXCEPTION_MULTIPLIER = 1.4

  const finalScores = stats
    .map((entry) => ({
      ...entry,
      finalPoints:
        entry.team === winningTeam ? entry.points + WINNING_TEAM_BONUS : entry.points,
    }))
    .sort((left, right) => right.finalPoints - left.finalPoints)

  const top = finalScores[0]

  if (!top) {
    return null
  }

  const topIsLoser = top.team !== winningTeam

  if (topIsLoser && top.points < EXCEPTION_MULTIPLIER * bestWinnerRaw) {
    const bestWinner = finalScores.find((entry) => entry.team === winningTeam)

    if (bestWinner) {
      return {
        playerId: bestWinner.playerId,
        playerName: bestWinner.playerName,
        runs: bestWinner.runs,
        wickets: bestWinner.wickets,
      }
    }
  }

  return {
    playerId: top.playerId,
    playerName: top.playerName,
    runs: top.runs,
    wickets: top.wickets,
  }
}
