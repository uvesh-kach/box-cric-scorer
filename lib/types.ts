export type Player = {
  id: string
  name: string
}

export type WicketType =
  | "bowled"
  | "lbw"
  | "caught"
  | "stumping"
  | "run_out"
  | "hit_wicket"
  | "retired_out"

export type BallEvent = {
  runs: number
  isWicket?: boolean
  wicketType?: WicketType
  dismissedPlayerId?: string
  fielderId?: string
  extraType?: "wide" | "no-ball"
  facedById?: string
  bowledById?: string
  overNumber?: number
  isLegalDelivery?: boolean
}

export type MatchState = {
  id: string
  seriesId: string
  teamA: string
  teamB: string
  battingTeam: "A" | "B"
  firstInningsScore: number | null
  target: number | null
  oversPerInnings: number
  wideExtra: boolean
  noBallExtra: boolean
  playersA: Player[]
  playersB: Player[]

  striker: Player
  nonStriker: Player
  bowler: Player
  battingOrder: Player[]
  dismissedPlayerIds: string[]
  pendingBatterSlot: "striker" | "nonStriker" | null
  pendingBowlerChange: boolean

  score: number
  wickets: number
  overs: number
  balls: number

  currentInnings: 1 | 2

  events: BallEvent[]
  inningsHistory?: InningsRecord[]

  status: "live" | "innings_break" | "completed"
  syncStatus?: "synced" | "pending" | "failed"
}

export type InningsRecord = {
  inningsNumber: 1 | 2
  battingTeam: "A" | "B"
  striker: Player
  nonStriker: Player
  bowler: Player
  score: number
  wickets: number
  overs: number
  balls: number
  battingOrder: Player[]
  dismissedPlayerIds: string[]
  events: BallEvent[]
  status: MatchState["status"]
}
