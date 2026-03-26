import { BallEvent, MatchState } from "@/lib/types"

export function applyBall(state: MatchState, ball: BallEvent) {
  const newState = { ...state }
  const scoredBall: BallEvent = {
    ...ball,
    facedById: state.striker.id,
    bowledById: state.bowler.id,
  }

  let isLegalBall = true

  // extras
  if (scoredBall.extraType === "wide") {
    if (newState.wideExtra) {
      newState.score += 1
    }
    isLegalBall = false
  }

  if (scoredBall.extraType === "no-ball") {
    if (newState.noBallExtra) {
      newState.score += 1
    }
    isLegalBall = false
  }

  // runs
  newState.score += scoredBall.runs

  // wicket
  if (scoredBall.isWicket) {
    newState.wickets += 1
  }

  // ball count
  if (isLegalBall) {
    newState.balls += 1
  }

  // over complete
  if (newState.balls === 6) {
    newState.overs += 1
    newState.balls = 0

    // change strike
    ;[newState.striker, newState.nonStriker] = [
      newState.nonStriker,
      newState.striker,
    ]
  }

  // rotate strike
  if (scoredBall.runs % 2 === 1) {
    ;[newState.striker, newState.nonStriker] = [
      newState.nonStriker,
      newState.striker,
    ]
  }

  newState.events = [...newState.events, scoredBall]

  return newState
}
