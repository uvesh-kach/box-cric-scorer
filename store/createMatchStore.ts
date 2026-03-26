import { create } from "zustand"

import { MatchState } from "@/lib/types"

type Player = {
  id: string
  name: string
}

type Store = {
  seriesId: string | null
  teamA: string
  teamB: string
  overs: number
  wideExtra: boolean
  noBallExtra: boolean

  playersA: Player[]
  playersB: Player[]

  setConfig: (data: Partial<Store>) => void
  setPlayers: (team: "A" | "B", players: Player[]) => void
  preloadFromMatch: (match: MatchState) => void
  reset: () => void
}

export const useCreateMatchStore = create<Store>((set) => ({
  seriesId: null,
  teamA: "",
  teamB: "",
  overs: 8,
  wideExtra: true,
  noBallExtra: false,

  playersA: [],
  playersB: [],

  setConfig: (data) => set(data),

  setPlayers: (team, players) =>
    set((state) => ({
      ...state,
      ...(team === "A" ? { playersA: players } : { playersB: players }),
    })),

  preloadFromMatch: (match) =>
    set({
      seriesId: match.seriesId,
      teamA: match.teamA,
      teamB: match.teamB,
      overs: match.oversPerInnings,
      wideExtra: match.wideExtra,
      noBallExtra: match.noBallExtra,
      playersA: match.playersA,
      playersB: match.playersB,
    }),

  reset: () =>
    set({
      seriesId: null,
      teamA: "",
      teamB: "",
      overs: 8,
      wideExtra: true,
      noBallExtra: false,
      playersA: [],
      playersB: [],
    }),
}))
