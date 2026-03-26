import { MatchState } from "@/lib/types"

const KEY = "live_match"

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
