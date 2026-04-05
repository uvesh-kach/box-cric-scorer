import { MatchState, InningsRecord, Player, BallEvent } from "@/lib/types"
import {
  BALLS_PER_OVER,
  getTotalRunsForBall,
  isLegalDelivery,
  wicketCountsForBowler,
} from "@/lib/match-engine"

export function snapshotCurrentInnings(match: MatchState): InningsRecord {
  return {
    inningsNumber: match.currentInnings,
    battingTeam: match.battingTeam,
    striker: match.striker,
    nonStriker: match.nonStriker,
    bowler: match.bowler,
    score: match.score,
    wickets: match.wickets,
    overs: match.overs,
    balls: match.balls,
    battingOrder: match.battingOrder,
    dismissedPlayerIds: match.dismissedPlayerIds,
    events: match.events,
    status: match.status,
  }
}

export function upsertInningsHistory(
  history: InningsRecord[] | undefined,
  innings: InningsRecord
) {
  const remaining = (history ?? []).filter(
    (entry) => entry.inningsNumber !== innings.inningsNumber
  )

  return [...remaining, innings].sort(
    (left, right) => left.inningsNumber - right.inningsNumber
  )
}

export function getInningsRecords(match: MatchState) {
  const history = match.inningsHistory ?? []
  const hasCurrentInHistory = history.some(
    (entry) => entry.inningsNumber === match.currentInnings
  )

  if (
    match.status === "completed" ||
    match.status === "live" ||
    match.status === "innings_break"
  ) {
    const currentSnapshot = snapshotCurrentInnings(match)

    if (!hasCurrentInHistory || match.status !== "innings_break") {
      return upsertInningsHistory(history, currentSnapshot)
    }
  }

  return history
}

export function getMatchResultSummary(match: MatchState) {
  if (match.currentInnings !== 2 || match.target === null) {
    return {
      headline:
        match.status === "innings_break"
          ? `Target: ${match.target ?? 0}`
          : "Match in progress",
      detail: "",
    }
  }

  const battingTeamName = getTeamName(match, match.battingTeam)
  const bowlingTeam = match.battingTeam === "A" ? "B" : "A"
  const bowlingTeamName = getTeamName(match, bowlingTeam)
  const battingPlayers =
    match.battingTeam === "A" ? match.playersA : match.playersB
  const wicketsRemaining = Math.max(battingPlayers.length - 1 - match.wickets, 0)
  const runsNeeded = Math.max((match.target ?? 0) - match.score, 0)

  if (match.score >= match.target) {
    return {
      headline: `${battingTeamName} won`,
      detail: `Won by ${wicketsRemaining} wickets`,
    }
  }

  if (match.status === "completed") {
    return {
      headline: `${bowlingTeamName} won`,
      detail: `Won by ${runsNeeded} runs`,
    }
  }

  const ballsBowled = match.overs * BALLS_PER_OVER + match.balls
  const ballsLeft = Math.max(match.oversPerInnings * BALLS_PER_OVER - ballsBowled, 0)

  return {
    headline: "Match in progress",
    detail: `${battingTeamName} need ${Math.max(match.target - match.score, 0)} from ${ballsLeft} balls`,
  }
}

export function getInningsScorecard(
  match: MatchState,
  innings: InningsRecord
) {
  const battingPlayers =
    innings.battingTeam === "A" ? match.playersA : match.playersB
  const bowlingPlayers =
    innings.battingTeam === "A" ? match.playersB : match.playersA
  const playerMap = new Map<string, Player>(
    [...match.playersA, ...match.playersB].map((player) => [player.id, player])
  )

  const battingStats = new Map<
    string,
    {
      player: Player
      runs: number
      balls: number
      fours: number
      sixes: number
      dismissal: string
      hasBatted: boolean
    }
  >()

  battingPlayers.forEach((player) => {
    battingStats.set(player.id, {
      player,
      runs: 0,
      balls: 0,
      fours: 0,
      sixes: 0,
      dismissal: "DNB",
      hasBatted: false,
    })
  })

  innings.events.forEach((event) => {
    if (event.facedById) {
      const stat = battingStats.get(event.facedById)

      if (stat) {
        stat.hasBatted = true
        stat.runs += event.runs

        if (isLegalDelivery(event)) {
          stat.balls += 1
        }

        if (event.runs === 4) {
          stat.fours += 1
        }

        if (event.runs === 6) {
          stat.sixes += 1
        }
      }
    }

    if (event.isWicket && event.dismissedPlayerId) {
      const stat = battingStats.get(event.dismissedPlayerId)

      if (stat) {
        stat.hasBatted = true
        stat.dismissal = describeDismissal(event, playerMap)
      }
    }
  })

  ;[innings.striker, innings.nonStriker].forEach((player) => {
    const stat = battingStats.get(player.id)

    if (stat) {
      stat.hasBatted = true

      if (stat.dismissal === "DNB") {
        stat.dismissal = "not out"
      }
    }
  })

  const batting = Array.from(battingStats.values()).filter((entry) => entry.hasBatted)

  const bowlingStats = new Map<
    string,
    {
      player: Player
      balls: number
      runs: number
      wickets: number
    }
  >()

  bowlingPlayers.forEach((player) => {
    bowlingStats.set(player.id, {
      player,
      balls: 0,
      runs: 0,
      wickets: 0,
    })
  })

  innings.events.forEach((event) => {
    if (!event.bowledById) {
      return
    }

    const stat = bowlingStats.get(event.bowledById)

    if (!stat) {
      return
    }

    stat.runs += getTotalRunsForBall(event, match)

    if (isLegalDelivery(event)) {
      stat.balls += 1
    }

    if (event.isWicket && wicketCountsForBowler(event.wicketType)) {
      stat.wickets += 1
    }
  })

  const bowling = Array.from(bowlingStats.values()).filter(
    (entry) => entry.balls > 0 || entry.runs > 0 || entry.wickets > 0
  )

  return { batting, bowling }
}

function getTeamName(match: MatchState, team: "A" | "B") {
  return team === "A" ? match.teamA : match.teamB
}

function describeDismissal(
  event: BallEvent,
  playerMap: Map<string, Player>
) {
  const fielderName = event.fielderId ? playerMap.get(event.fielderId)?.name : undefined
  const bowlerName = event.bowledById ? playerMap.get(event.bowledById)?.name : "bowler"

  switch (event.wicketType) {
    case "bowled":
      return `b ${bowlerName}`
    case "lbw":
      return `lbw b ${bowlerName}`
    case "caught":
      return fielderName ? `c ${fielderName} b ${bowlerName}` : `c b ${bowlerName}`
    case "stumping":
      return fielderName ? `st ${fielderName} b ${bowlerName}` : `st b ${bowlerName}`
    case "run_out":
      return fielderName ? `run out (${fielderName})` : "run out"
    case "hit_wicket":
      return `hit wicket b ${bowlerName}`
    case "retired_out":
      return "retired out"
    default:
      return "out"
  }
}

/**
 * Point scoring system:
 *   Batting  – 1pt per run, +1 for a four, +2 for a six
 *   Bowling  – 1pt per dot ball, +20 per wicket (that counts for bowler)
 *   Fielding – +10 per catch/stumping/run-out assist
 *
 * Winning-team bias:
 *   Every player from the winning team receives a flat +30 bonus on top of
 *   their raw performance points when determining the final winner.
 *   A losing-team player can still win PTM only if their *raw* performance
 *   score is at least 40% higher than the best winning-team player's raw score,
 *   which signals a genuinely exceptional individual performance that transcends
 *   the team result.
 */
export function calculatePlayerOfTheMatch(match: MatchState) {
  if (match.status !== "completed") return null

  const inningsRecords = getInningsRecords(match)
  const playersMap = new Map<string, Player>(
    [...match.playersA, ...match.playersB].map((p) => [p.id, p])
  )

  // Determine which team won -----------------------------------------------
  // The winning batting team in innings 2 chased successfully; otherwise the
  // innings-1 bowling team (who defended) won.
  let winningTeam: "A" | "B" | null = null
  if (match.currentInnings === 2 && match.target !== null) {
    if (match.score >= match.target) {
      // Chasing team won
      winningTeam = match.battingTeam
    } else {
      // Defending team won
      winningTeam = match.battingTeam === "A" ? "B" : "A"
    }
  }

  const winningTeamPlayerIds = new Set<string>(
    winningTeam === "A"
      ? match.playersA.map((p) => p.id)
      : winningTeam === "B"
      ? match.playersB.map((p) => p.id)
      : []
  )

  // Accumulate raw performance points ----------------------------------------
  const rawPoints = new Map<string, {
    player: Player
    runs: number
    wickets: number
    catches: number
    points: number
  }>()

  playersMap.forEach((player, id) => {
    rawPoints.set(id, { player, runs: 0, wickets: 0, catches: 0, points: 0 })
  })

  inningsRecords.forEach((innings) => {
    innings.events.forEach((event) => {
      // Batting
      if (event.facedById) {
        const stat = rawPoints.get(event.facedById)
        if (stat) {
          stat.runs += event.runs
          stat.points += event.runs
          if (event.runs === 4) stat.points += 1   // boundary bonus
          if (event.runs === 6) stat.points += 2   // six bonus
        }
      }

      // Bowling
      if (event.bowledById) {
        const stat = rawPoints.get(event.bowledById)
        if (stat) {
          if (getTotalRunsForBall(event, match) === 0 && !event.extraType) {
            stat.points += 1 // dot-ball bonus
          }
          if (event.isWicket && event.wicketType && wicketCountsForBowler(event.wicketType)) {
            stat.wickets += 1
            stat.points += 20
          }
        }
      }

      // Fielding
      if (event.isWicket && event.fielderId) {
        const stat = rawPoints.get(event.fielderId)
        if (stat) {
          stat.catches += 1
          stat.points += 10
        }
      }
    })
  })

  const statsArray = Array.from(rawPoints.values())
  if (statsArray.length === 0) return null
  if (statsArray.every((s) => s.points === 0)) return null

  // Winning-team bias --------------------------------------------------------
  // The exception threshold: a losing player needs raw points ≥ 1.4× the best
  // winning-team player's raw points to overcome the winner bias.
  const WINNING_TEAM_BONUS = 30
  const EXCEPTION_MULTIPLIER = 1.4

  const bestWinnerRaw = winningTeam
    ? Math.max(
        0,
        ...statsArray
          .filter((s) => winningTeamPlayerIds.has(s.player.id))
          .map((s) => s.points)
      )
    : 0

  // Build final scores
  const finalScores = statsArray.map((s) => {
    const isWinner = winningTeamPlayerIds.has(s.player.id)
    const finalPoints = isWinner ? s.points + WINNING_TEAM_BONUS : s.points
    return { ...s, finalPoints }
  })

  finalScores.sort((a, b) => b.finalPoints - a.finalPoints)

  const top = finalScores[0]
  const topIsLoser = winningTeam && !winningTeamPlayerIds.has(top.player.id)

  // If the top scorer is from the losing team, only keep them if they
  // genuinely dominated (raw score ≥ 1.4× the best winner's raw score).
  if (topIsLoser && top.points < EXCEPTION_MULTIPLIER * bestWinnerRaw) {
    // Fall back to the best winner
    const bestWinner = finalScores.find((s) => winningTeamPlayerIds.has(s.player.id))
    return bestWinner ?? top
  }

  return top
}
