import { create } from "zustand"
import { MatchState, BallEvent } from "@/lib/types"
import { applyBall } from "@/lib/match-engine"
import { clearMatch, loadMatch, saveMatch } from "@/lib/storage"

type Store = {
  match: MatchState | null
  hydrated: boolean
  hydrateMatch: () => void
  setMatch: (m: MatchState) => void
  addBall: (ball: BallEvent) => void
  reset: () => void
}

export const useMatchStore = create<Store>((set, get) => ({
  match: null,
  hydrated: false,

  hydrateMatch: () => {
    if (get().hydrated || typeof window === "undefined") {
      return
    }

    set({
      match: loadMatch(),
      hydrated: true,
    })
  },

  setMatch: (m) => {
    saveMatch(m)
    set({ match: m })
  },

  addBall: (ball) => {
    const current = get().match
    if (!current) return

    const updated = applyBall(current, ball)

    set({ match: updated })

    // 💾 persist after every ball
    saveMatch(updated)
  },

  reset: () => {
    clearMatch()
    set({ match: null })
  }
}))
