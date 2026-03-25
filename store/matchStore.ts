import { create } from "zustand"
import { MatchState, BallEvent } from "@/lib/types"
import { applyBall } from "@/lib/match-engine"
import { saveMatch } from "@/lib/storage"

type Store = {
  match: MatchState | null
  setMatch: (m: MatchState) => void
  addBall: (ball: BallEvent) => void
  reset: () => void
}

export const useMatchStore = create<Store>((set, get) => ({
  match: null,

  setMatch: (m) => set({ match: m }),

  addBall: (ball) => {
    const current = get().match
    if (!current) return

    const updated = applyBall(current, ball)

    set({ match: updated })

    // 💾 persist after every ball
    saveMatch(updated)
  },

  reset: () => set({ match: null })
}))