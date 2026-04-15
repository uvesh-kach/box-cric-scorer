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
