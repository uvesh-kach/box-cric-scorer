export type HistoryMatchSummary = {
  id: string
  seriesId: string | null
  teamA: string
  teamB: string
  oversPerInnings: number
  resultText: string
  createdAt: string
}

export type HistorySeriesEntry = {
  kind: "series"
  seriesId: string
  seriesName: string | null
  teamA: string
  teamB: string
  resultText: string
  matches: HistoryMatchSummary[]
}

export type HistoryStandaloneEntry = {
  kind: "standalone"
  match: HistoryMatchSummary
}

export type HistoryEntry = HistorySeriesEntry | HistoryStandaloneEntry

export type HistoryResponse = {
  entries: HistoryEntry[]
}

export type HistoryBattingEntry = {
  playerId: string
  playerName: string
  runs: number
  balls: number
  fours: number
  sixes: number
  dismissal: string
}

export type HistoryBowlingEntry = {
  playerId: string
  playerName: string
  balls: number
  runs: number
  wickets: number
}

export type HistoryMatchInningsDetail = {
  inningsId: string
  battingTeam: "A" | "B"
  teamName: string
  bowlingTeamName: string
  totalRuns: number
  wickets: number
  overs: number
  balls: number
  batting: HistoryBattingEntry[]
  bowling: HistoryBowlingEntry[]
}

export type HistoryMatchDetail = {
  id: string
  seriesId: string | null
  teamA: string
  teamB: string
  oversPerInnings: number
  createdAt: string
  resultText: string
  playerOfTheMatch: HistoryPlayerOfTheMatch | null
  innings: HistoryMatchInningsDetail[]
}

export type HistoryPlayerOfTheMatch = {
  playerId: string
  playerName: string
  runs: number
  wickets: number
}
