import { MatchState } from "@/lib/types"

const KEY = "live_match"
const COMPLETED_KEY = "completed_matches"

export function saveMatch(state: MatchState) {
  localStorage.setItem(KEY, JSON.stringify({
    version: 1,
    state
  }))
}

export function loadMatch(): MatchState | null {
  const data = localStorage.getItem(KEY)
  return data ? JSON.parse(data).state : null
}

export function clearMatch() {
  localStorage.removeItem(KEY)
}

export function saveCompletedMatch(state: MatchState) {
  const existing = loadCompletedMatches().filter((match) => match.id !== state.id)
  localStorage.setItem(COMPLETED_KEY, JSON.stringify([state, ...existing]))
}

export function loadCompletedMatches(): MatchState[] {
  const data = localStorage.getItem(COMPLETED_KEY)
  return data ? JSON.parse(data) : []
}

export function loadCompletedMatchById(matchId: string): MatchState | undefined {
  return loadCompletedMatches().find((match) => match.id === matchId)
}
