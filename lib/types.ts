export type Player = {
  id: string
  name: string
}

export type BallEvent = {
  runs: number
  isWicket?: boolean
  wicketType?: string
  extraType?: "wide" | "no-ball"
  facedById?: string
  bowledById?: string
}

export type MatchState = {
  id: string
  teamA: string
  teamB: string
  oversPerInnings: number
  wideExtra: boolean
  noBallExtra: boolean
  playersA: Player[]
  playersB: Player[]

  striker: Player
  nonStriker: Player
  bowler: Player
  battingOrder: Player[]

  score: number
  wickets: number
  overs: number
  balls: number

  currentInnings: 1 | 2

  events: BallEvent[]

  status: "live" | "completed"
}
