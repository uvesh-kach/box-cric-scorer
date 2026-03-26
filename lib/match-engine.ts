import { BallEvent, MatchState, WicketType } from "@/lib/types"

export const BALLS_PER_OVER = 6

export function isLegalDelivery(ball: BallEvent) {
  if (ball.wicketType === "retired_out") {
    return false
  }

  return !ball.extraType
}

export function getExtraRuns(
  ball: BallEvent,
  rules: Pick<MatchState, "wideExtra" | "noBallExtra">
) {
  if (ball.extraType === "wide") {
    return rules.wideExtra ? 1 : 0
  }

  if (ball.extraType === "no-ball") {
    return rules.noBallExtra ? 1 : 0
  }

  return 0
}

export function getTotalRunsForBall(
  ball: BallEvent,
  rules: Pick<MatchState, "wideExtra" | "noBallExtra">
) {
  return ball.runs + getExtraRuns(ball, rules)
}

export function wicketCountsForBowler(wicketType?: WicketType) {
  return wicketType !== "run_out" && wicketType !== "retired_out"
}

export function applyBall(state: MatchState, ball: BallEvent): MatchState {
  if (state.status !== "live") {
    return state
  }

  if (state.pendingBatterSlot || state.pendingBowlerChange) {
    return state
  }

  if (state.overs >= state.oversPerInnings && state.balls === 0) {
    return {
      ...state,
      status: "completed",
    }
  }

  const newState: MatchState = { ...state }
  const legalDelivery = isLegalDelivery(ball)
  const scoredBall: BallEvent = {
    ...ball,
    facedById: state.striker.id,
    bowledById: state.bowler.id,
    overNumber: state.overs + 1,
    isLegalDelivery: legalDelivery,
  }
  const dismissedPlayerId = scoredBall.isWicket
    ? scoredBall.dismissedPlayerId ?? state.striker.id
    : undefined
  if (dismissedPlayerId) {
    scoredBall.dismissedPlayerId = dismissedPlayerId
  }

  // runs
  newState.score += getTotalRunsForBall(scoredBall, newState)

  // wicket
  if (scoredBall.isWicket && dismissedPlayerId) {
    newState.wickets += 1
    newState.dismissedPlayerIds = [
      ...newState.dismissedPlayerIds,
      dismissedPlayerId,
    ]
  }

  // ball count
  if (legalDelivery) {
    newState.balls += 1
  }

  // rotate strike
  if (scoredBall.runs % 2 === 1) {
    ;[newState.striker, newState.nonStriker] = [
      newState.nonStriker,
      newState.striker,
    ]
  }

  // over complete
  if (newState.balls === BALLS_PER_OVER) {
    newState.overs += 1
    newState.balls = 0
    newState.pendingBowlerChange = true

    // change strike
    ;[newState.striker, newState.nonStriker] = [
      newState.nonStriker,
      newState.striker,
    ]
  }

  newState.events = [...newState.events, scoredBall]

  if (
    newState.currentInnings === 2 &&
    newState.target !== null &&
    newState.score >= newState.target
  ) {
    newState.status = "completed"
    return newState
  }

  if (scoredBall.isWicket) {
    const battingPlayers =
      newState.battingTeam === "A" ? newState.playersA : newState.playersB

    const availableBatters = battingPlayers.filter(
      (player) =>
        player.id !== newState.striker.id &&
        player.id !== newState.nonStriker.id &&
        !newState.dismissedPlayerIds.includes(player.id)
    )

    if (availableBatters.length === 0) {
      if (newState.currentInnings === 1) {
        newState.firstInningsScore = newState.score
        newState.target = newState.score + 1
        newState.status = "innings_break"
      } else {
        newState.status = "completed"
      }
      newState.pendingBatterSlot = null
      newState.pendingBowlerChange = false
    } else {
      const pendingSlot =
        dismissedPlayerId && newState.nonStriker.id === dismissedPlayerId
          ? "nonStriker"
          : "striker"

      newState.pendingBatterSlot = pendingSlot
    }
  }

  if (newState.overs >= newState.oversPerInnings && newState.balls === 0) {
    if (newState.currentInnings === 1) {
      newState.firstInningsScore = newState.score
      newState.target = newState.score + 1
      newState.status = "innings_break"
    } else {
      newState.status = "completed"
    }
    newState.pendingBowlerChange = false
  }

  return newState
}
