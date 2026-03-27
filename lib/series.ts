import { MatchState } from "@/lib/types"
import { getMatchResultSummary } from "@/lib/match-summary"

export type SeriesStanding = {
  teamA: string
  teamB: string
  teamAWins: number
  teamBWins: number
  format: string
}

export function calculateSeriesStanding(
  match: MatchState,
  completedMatches: MatchState[]
): SeriesStanding {
  let teamAWins = 0
  let teamBWins = 0

  // Count wins from completed matches in the series
  completedMatches.forEach((m) => {
    if (m.seriesId !== match.seriesId) return

    const result = getMatchResultSummary(m)
    const teamAName = m.teamA
    const teamBName = m.teamB

    if (result.headline.includes(`${teamAName} won`)) {
      teamAWins++
    } else if (result.headline.includes(`${teamBName} won`)) {
      teamBWins++
    }
  })

  return {
    teamA: match.teamA,
    teamB: match.teamB,
    teamAWins,
    teamBWins,
    format: `${teamAWins}-${teamBWins}`,
  }
}

export function getSeriesLeadText(standing: SeriesStanding): string {
  const { teamA, teamB, teamAWins, teamBWins } = standing

  if (teamAWins === 0 && teamBWins === 0) {
    return "" // Series hasn't started yet
  }

  if (teamAWins > teamBWins) {
    return `${teamA} leads (${teamAWins}-${teamBWins})`
  }

  if (teamBWins > teamAWins) {
    return `${teamB} leads (${teamBWins}-${teamAWins})`
  }

  return `Series tied (${teamAWins}-${teamBWins})`
}
