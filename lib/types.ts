export type Player = {
  id: string
  name: string
}

export type BallEvent = {
  runs: number
  isWicket?: boolean
  wicketType?: string
  extraType?: "wide" | "no-ball"
}

export type MatchState = {
  id: string
  teamA: string
  teamB: string
  playersA: Player[]
  playersB: Player[]

  striker: Player
  nonStriker: Player
  bowler: Player

  score: number
  wickets: number
  overs: number
  balls: number

  currentInnings: 1 | 2

  events: BallEvent[]

  status: "live" | "completed"
}