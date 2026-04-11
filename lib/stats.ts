import { MatchState, Player } from "@/lib/types"
import { BALLS_PER_OVER } from "@/lib/match-engine"
import { getInningsRecords, getInningsScorecard } from "@/lib/match-summary"

export type BattingLeaderboardEntry = {
  player: Player
  innings: number
  outs: number
  runs: number
  balls: number
  fours: number
  sixes: number
  highScore: number
  fifties: number
  hundreds: number
}

export type BowlingLeaderboardEntry = {
  player: Player
  innings: number
  balls: number
  runs: number
  wickets: number
  bestBowlingWickets: number
  bestBowlingRuns: number
  fourWicketHauls: number
  fiveWicketHauls: number
}

export type OverallPlayerStats = {
  battingLeaders: BattingLeaderboardEntry[]
  bowlingLeaders: BowlingLeaderboardEntry[]
  completedMatches: number
  playerCount: number
}

export function calculateOverallPlayerStats(
  matches: MatchState[]
): OverallPlayerStats {
  const battingStats = new Map<string, BattingLeaderboardEntry>()
  const bowlingStats = new Map<string, BowlingLeaderboardEntry>()
  const playerIds = new Set<string>()

  for (const match of matches) {
    const inningsRecords = getInningsRecords(match)

    for (const player of [...match.playersA, ...match.playersB]) {
      playerIds.add(player.id)
    }

    for (const innings of inningsRecords) {
      const scorecard = getInningsScorecard(match, innings)

      for (const entry of scorecard.batting) {
        const current = battingStats.get(entry.player.id) ?? {
          player: entry.player,
          innings: 0,
          outs: 0,
          runs: 0,
          balls: 0,
          fours: 0,
          sixes: 0,
          highScore: 0,
          fifties: 0,
          hundreds: 0,
        }

        current.innings += 1
        current.runs += entry.runs
        current.balls += entry.balls
        current.fours += entry.fours
        current.sixes += entry.sixes
        current.highScore = Math.max(current.highScore, entry.runs)

        if (entry.dismissal !== "not out") {
          current.outs += 1
        }

        if (entry.runs >= 100) {
          current.hundreds += 1
        } else if (entry.runs >= 50) {
          current.fifties += 1
        }

        battingStats.set(entry.player.id, current)
      }

      for (const entry of scorecard.bowling) {
        const current = bowlingStats.get(entry.player.id) ?? {
          player: entry.player,
          innings: 0,
          balls: 0,
          runs: 0,
          wickets: 0,
          bestBowlingWickets: 0,
          bestBowlingRuns: 0,
          fourWicketHauls: 0,
          fiveWicketHauls: 0,
        }

        current.innings += 1
        current.balls += entry.balls
        current.runs += entry.runs
        current.wickets += entry.wickets

        if (
          entry.wickets > current.bestBowlingWickets ||
          (entry.wickets === current.bestBowlingWickets &&
            (current.bestBowlingWickets === 0 || entry.runs < current.bestBowlingRuns))
        ) {
          current.bestBowlingWickets = entry.wickets
          current.bestBowlingRuns = entry.runs
        }

        if (entry.wickets === 4) {
          current.fourWicketHauls += 1
        }

        if (entry.wickets >= 5) {
          current.fiveWicketHauls += 1
        }

        bowlingStats.set(entry.player.id, current)
      }
    }
  }

  const battingLeaders = Array.from(battingStats.values()).sort((left, right) => {
    if (right.runs !== left.runs) {
      return right.runs - left.runs
    }

    if (right.highScore !== left.highScore) {
      return right.highScore - left.highScore
    }

    return getBattingStrikeRate(right) - getBattingStrikeRate(left)
  })

  const bowlingLeaders = Array.from(bowlingStats.values()).sort((left, right) => {
    if (right.wickets !== left.wickets) {
      return right.wickets - left.wickets
    }

    if (getBowlingEconomy(left) !== getBowlingEconomy(right)) {
      return getBowlingEconomy(left) - getBowlingEconomy(right)
    }

    return getBowlingStrikeRate(left) - getBowlingStrikeRate(right)
  })

  return {
    battingLeaders,
    bowlingLeaders,
    completedMatches: matches.length,
    playerCount: playerIds.size,
  }
}

export function getBattingStrikeRate(entry: BattingLeaderboardEntry) {
  if (entry.balls === 0) {
    return 0
  }

  return (entry.runs * 100) / entry.balls
}

export function getBattingAverage(entry: BattingLeaderboardEntry) {
  if (entry.outs === 0) {
    return null
  }

  return entry.runs / entry.outs
}

export function getBowlingEconomy(entry: BowlingLeaderboardEntry) {
  if (entry.balls === 0) {
    return 0
  }

  return (entry.runs * BALLS_PER_OVER) / entry.balls
}

export function getBowlingAverage(entry: BowlingLeaderboardEntry) {
  if (entry.wickets === 0) {
    return null
  }

  return entry.runs / entry.wickets
}

export function getBowlingStrikeRate(entry: BowlingLeaderboardEntry) {
  if (entry.wickets === 0) {
    return Number.POSITIVE_INFINITY
  }

  return entry.balls / entry.wickets
}

export function formatBestBowling(entry: BowlingLeaderboardEntry) {
  return `${entry.bestBowlingWickets}/${entry.bestBowlingRuns}`
}
