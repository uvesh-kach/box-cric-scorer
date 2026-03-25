import { MatchState, BallEvent } from "./types"

export function applyBall(state: MatchState, ball: BallEvent): MatchState {
  let newState = { ...state }

  // runs
  newState.score += ball.runs

  // wicket
  if (ball.isWicket) {
    newState.wickets += 1
  }

  // ball count (ignore wide/no-ball)
  if (!ball.extraType) {
    newState.balls += 1
  }

  // over logic
  if (newState.balls === 6) {
    newState.overs += 1
    newState.balls = 0

    // change strike
    ;[newState.striker, newState.nonStriker] = [
      newState.nonStriker,
      newState.striker,
    ]
  }

  // strike rotate on odd runs
  if (ball.runs % 2 === 1) {
    ;[newState.striker, newState.nonStriker] = [
      newState.nonStriker,
      newState.striker,
    ]
  }

  newState.events.push(ball)

  return newState
}