import { create } from "zustand"

type Player = {
  id: string
  name: string
}

type Store = {
  teamA: string
  teamB: string
  overs: number
  wideExtra: boolean
  noBallExtra: boolean

  playersA: Player[]
  playersB: Player[]

  setConfig: (data: Partial<Store>) => void
  setPlayers: (team: "A" | "B", players: Player[]) => void
}

export const useCreateMatchStore = create<Store>((set) => ({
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
}))