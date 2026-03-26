import { create } from "zustand"
import { BallEvent, MatchState, Player } from "@/lib/types"
import { applyBall } from "@/lib/match-engine"
import { clearMatch, loadMatch, saveMatch } from "@/lib/storage"
import { snapshotCurrentInnings, upsertInningsHistory } from "@/lib/match-summary"

type Store = {
  match: MatchState | null
  history: MatchState[]
  hydrated: boolean
  hydrateMatch: () => void
  setMatch: (m: MatchState) => void
  addBall: (ball: BallEvent) => void
  undoLastBall: () => void
  selectNextBatter: (player: Player) => void
  selectNextBowler: (player: Player) => void
  startNextInnings: (setup: {
    striker: Player
    nonStriker: Player
    bowler: Player
  }) => void
  closeCurrentInnings: () => void
  reset: () => void
}

export const useMatchStore = create<Store>((set, get) => ({
  match: null,
  history: [],
  hydrated: false,

  hydrateMatch: () => {
    if (get().hydrated || typeof window === "undefined") {
      return
    }

    const storedMatch = loadMatch()

    set({
      match: storedMatch
        ? {
            ...storedMatch,
            seriesId: storedMatch.seriesId ?? storedMatch.id,
            battingTeam:
              storedMatch.battingTeam ??
              (storedMatch.playersA.some(
                (player) => player.id === storedMatch.striker.id
              ) ||
              storedMatch.playersA.some(
                (player) => player.id === storedMatch.nonStriker.id
              )
                ? "A"
                : "B"),
            dismissedPlayerIds: storedMatch.dismissedPlayerIds ?? [],
            pendingBatterSlot: storedMatch.pendingBatterSlot ?? null,
            pendingBowlerChange: storedMatch.pendingBowlerChange ?? false,
            firstInningsScore: storedMatch.firstInningsScore ?? null,
            target: storedMatch.target ?? null,
            inningsHistory: storedMatch.inningsHistory ?? [],
          }
        : null,
      hydrated: true,
    })
  },

  setMatch: (m) => {
    saveMatch(m)
    set({ match: m, history: [] })
  },

  addBall: (ball) => {
    const current = get().match
    if (!current || current.status !== "live") {
      return
    }

    const updated = applyBall(current, ball)
    const syncedUpdated =
      updated.status === "innings_break" || updated.status === "completed"
        ? {
            ...updated,
            inningsHistory: upsertInningsHistory(
              updated.inningsHistory,
              snapshotCurrentInnings(updated)
            ),
          }
        : updated

    set((state) => ({
      match: syncedUpdated,
      history: [...state.history, current],
    }))
    saveMatch(syncedUpdated)
  },

  undoLastBall: () => {
    const { history } = get()
    const previous = history[history.length - 1]

    if (!previous) {
      return
    }

    set({
      match: previous,
      history: history.slice(0, -1),
    })
    saveMatch(previous)
  },

  selectNextBatter: (player) => {
    const current = get().match
    if (!current || !current.pendingBatterSlot) {
      return
    }

    const updated: MatchState = {
      ...current,
      [current.pendingBatterSlot]: player,
      battingOrder:
        current.pendingBatterSlot === "striker"
          ? [player, current.nonStriker]
          : [current.striker, player],
      pendingBatterSlot: null,
    }

    set({ match: updated, history: [] })
    saveMatch(updated)
  },

  selectNextBowler: (player) => {
    const current = get().match
    if (!current || !current.pendingBowlerChange) {
      return
    }

    const updated: MatchState = {
      ...current,
      bowler: player,
      pendingBowlerChange: false,
    }

    set({ match: updated, history: [] })
    saveMatch(updated)
  },

  startNextInnings: ({ striker, nonStriker, bowler }) => {
    const current = get().match
    if (!current || current.status !== "innings_break") {
      return
    }

    const updated: MatchState = {
      ...current,
      battingTeam: current.battingTeam === "A" ? "B" : "A",
      striker,
      nonStriker,
      bowler,
      battingOrder: [striker, nonStriker],
      dismissedPlayerIds: [],
      pendingBatterSlot: null,
      pendingBowlerChange: false,
      score: 0,
      wickets: 0,
      overs: 0,
      balls: 0,
      currentInnings: 2,
      events: [],
      inningsHistory: upsertInningsHistory(
        current.inningsHistory,
        snapshotCurrentInnings(current)
      ),
      status: "live",
    }

    set({ match: updated, history: [] })
    saveMatch(updated)
  },

  closeCurrentInnings: () => {
    const current = get().match
    if (!current) {
      return
    }

    const updated: MatchState =
      current.currentInnings === 1
        ? {
            ...current,
            firstInningsScore: current.firstInningsScore ?? current.score,
            target: current.target ?? current.score + 1,
            pendingBatterSlot: null,
            pendingBowlerChange: false,
            inningsHistory: upsertInningsHistory(
              current.inningsHistory,
              snapshotCurrentInnings(current)
            ),
            status: "innings_break",
          }
        : {
            ...current,
            pendingBatterSlot: null,
            pendingBowlerChange: false,
            inningsHistory: upsertInningsHistory(
              current.inningsHistory,
              snapshotCurrentInnings(current)
            ),
            status: "completed",
          }

    set({ match: updated, history: [] })
    saveMatch(updated)
  },

  reset: () => {
    clearMatch()
    set({ match: null, history: [] })
  },
}))
