import { NextResponse } from "next/server"
import { db } from "@/lib/db"
import type { HistoryEntry, HistoryMatchSummary, HistoryResponse } from "@/lib/history"

export const dynamic = "force-dynamic"

type MatchWithHistoryData = Awaited<ReturnType<typeof getCompletedMatches>>[number]

type MatchHistorySummary = {
  summary: HistoryMatchSummary
  winner: "A" | "B" | null
  seriesName: string | null
}

export async function GET() {
  try {
    const matches = await getCompletedMatches()
    const matchSummaries = matches.map(buildMatchHistorySummary)

    const entries = buildHistoryEntries(matchSummaries)

    return NextResponse.json<HistoryResponse>({ entries })
  } catch (error) {
    console.error("History fetch error:", error)

    return NextResponse.json(
      { error: "Failed to load match history" },
      { status: 500 }
    )
  }
}

async function getCompletedMatches() {
  return db.match.findMany({
    where: { status: "completed" },
    orderBy: { createdAt: "desc" },
    include: {
      series: {
        select: {
          name: true,
        },
      },
      innings: {
        select: {
          battingTeam: true,
          totalRuns: true,
          wickets: true,
        },
      },
    },
  })
}

function buildMatchHistorySummary(match: MatchWithHistoryData): MatchHistorySummary {
  const teamAInnings = match.innings.find((innings) => innings.battingTeam === "A")
  const teamBInnings = match.innings.find((innings) => innings.battingTeam === "B")

  const winner = getWinner(teamAInnings?.totalRuns, teamBInnings?.totalRuns)

  return {
    winner,
    seriesName: match.series?.name ?? null,
    summary: {
      id: match.id,
      seriesId: match.seriesId,
      teamA: match.teamA,
      teamB: match.teamB,
      oversPerInnings: match.overs,
      createdAt: match.createdAt.toISOString(),
      resultText: getMatchResultText(match.teamA, match.teamB, teamAInnings, teamBInnings, winner),
    },
  }
}

function getWinner(teamARuns?: number, teamBRuns?: number) {
  if (teamARuns === undefined || teamBRuns === undefined) {
    return null
  }

  if (teamARuns > teamBRuns) {
    return "A"
  }

  if (teamBRuns > teamARuns) {
    return "B"
  }

  return null
}

function getMatchResultText(
  teamA: string,
  teamB: string,
  teamAInnings?: { totalRuns: number; wickets: number },
  teamBInnings?: { totalRuns: number; wickets: number },
  winner?: "A" | "B" | null
) {
  if (!teamAInnings || !teamBInnings) {
    return "Completed match"
  }

  const scoreline = `${teamA} ${formatScore(teamAInnings)} - ${teamB} ${formatScore(teamBInnings)}`

  if (!winner) {
    return `Match tied - ${scoreline}`
  }

  return `${winner === "A" ? teamA : teamB} won - ${scoreline}`
}

function formatScore(innings: { totalRuns: number; wickets: number }) {
  return `${innings.totalRuns}/${innings.wickets}`
}

function buildHistoryEntries(matchSummaries: MatchHistorySummary[]): HistoryEntry[] {
  const seriesMatches = new Map<string, MatchHistorySummary[]>()

  for (const matchSummary of matchSummaries) {
    if (!matchSummary.summary.seriesId) {
      continue
    }

    const existing = seriesMatches.get(matchSummary.summary.seriesId) ?? []
    existing.push(matchSummary)
    seriesMatches.set(matchSummary.summary.seriesId, existing)
  }

  const multiMatchSeriesIds = new Set(
    Array.from(seriesMatches.entries())
      .filter(([seriesId, matches]) => matches.length > 1 || (matches.length === 1 && matches[0].summary.id !== seriesId))
      .map(([seriesId]) => seriesId)
  )

  const entries: HistoryEntry[] = []
  const seenSeriesIds = new Set<string>()

  for (const matchSummary of matchSummaries) {
    const { seriesId } = matchSummary.summary

    if (!seriesId || !multiMatchSeriesIds.has(seriesId)) {
      entries.push({
        kind: "standalone",
        match: matchSummary.summary,
      })
      continue
    }

    if (seenSeriesIds.has(seriesId)) {
      continue
    }

    seenSeriesIds.add(seriesId)

    const matches = seriesMatches.get(seriesId) ?? []
    const latestMatch = matches[0]

    if (!latestMatch) {
      continue
    }

    const teamAWins = matches.filter((match) => match.winner === "A").length
    const teamBWins = matches.filter((match) => match.winner === "B").length

    entries.push({
      kind: "series",
      seriesId,
      seriesName: latestMatch.seriesName,
      teamA: latestMatch.summary.teamA,
      teamB: latestMatch.summary.teamB,
      resultText: getSeriesResultText(
        latestMatch.summary.teamA,
        latestMatch.summary.teamB,
        teamAWins,
        teamBWins
      ),
      matches: matches.map((match) => match.summary),
    })
  }

  return entries
}

function getSeriesResultText(
  teamA: string,
  teamB: string,
  teamAWins: number,
  teamBWins: number
) {
  if (teamAWins > teamBWins) {
    return `${teamA} won ${teamAWins}-${teamBWins}`
  }

  if (teamBWins > teamAWins) {
    return `${teamB} won ${teamBWins}-${teamAWins}`
  }

  return `Tied ${teamAWins}-${teamBWins}`
}
