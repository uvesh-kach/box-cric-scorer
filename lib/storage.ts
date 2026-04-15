import { MatchState } from "@/lib/types"

const KEY = "live_match"
const COMPLETED_KEY = "completed_matches"
const COMPLETED_MATCHES_UPDATED_EVENT = "completed-matches-updated"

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
  state.syncStatus = state.syncStatus || "pending"
  const existing = loadCompletedMatches().filter((match) => match.id !== state.id)
  localStorage.setItem(COMPLETED_KEY, JSON.stringify([state, ...existing]))
  window.dispatchEvent(new Event(COMPLETED_MATCHES_UPDATED_EVENT))
}

export async function syncCompletedMatch(state: MatchState) {
  try {
    const response = await fetch("/api/matches/sync", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(state),
    })

    if (response.ok) {
      state.syncStatus = "synced"
      saveCompletedMatch(state)
      return true
    } else {
      state.syncStatus = "failed"
      saveCompletedMatch(state)
      return false
    }
  } catch (e) {
    state.syncStatus = "failed"
    saveCompletedMatch(state)
    return false
  }
}

export function loadCompletedMatches(): MatchState[] {
  const data = localStorage.getItem(COMPLETED_KEY)
  return data ? JSON.parse(data) : []
}

export function loadCompletedMatchById(matchId: string): MatchState | undefined {
  return loadCompletedMatches().find((match) => match.id === matchId)
}

export function getCompletedMatchesStorageKey() {
  return COMPLETED_KEY
}

export function subscribeToCompletedMatches(callback: () => void) {
  const handleStorage = (event: StorageEvent) => {
    if (event.key === COMPLETED_KEY) {
      callback()
    }
  }

  const handleCustomUpdate = () => {
    callback()
  }

  window.addEventListener("storage", handleStorage)
  window.addEventListener(COMPLETED_MATCHES_UPDATED_EVENT, handleCustomUpdate)

  return () => {
    window.removeEventListener("storage", handleStorage)
    window.removeEventListener(COMPLETED_MATCHES_UPDATED_EVENT, handleCustomUpdate)
  }
}
