import { create } from "zustand"
import { BallEvent, MatchState, Player } from "@/lib/types"
import { applyBall } from "@/lib/match-engine"
import { clearMatch, loadMatch, saveMatch } from "@/lib/storage"
import { snapshotCurrentInnings, upsertInningsHistory } from "@/lib/match-summary"

type Store = {
  match: MatchState | null
  history: MatchState[]
  hydrated: boolean
  /** Snapshot saved just before a new batsman was confirmed — used for reselect. Cleared on next ball. */
  reselectBatterSnapshot: MatchState | null
  /** Snapshot saved just before a new bowler was confirmed — used for reselect. Cleared on next ball. */
  reselectBowlerSnapshot: MatchState | null
  hydrateMatch: () => void
  setMatch: (m: MatchState) => void
  addBall: (ball: BallEvent) => void
  undoLastBall: () => void
  selectNextBatter: (player: Player) => void
  /** Reverts the match to the state before the last batter was selected (re-opens batsman picker). */
  reselectBatter: () => void
  selectNextBowler: (player: Player) => void
  /** Reverts the match to the state before the last bowler was selected (re-opens bowler picker). */
  reselectBowler: () => void
  /** Swaps striker and non-striker without recording a ball. */
  swapStrike: () => void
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
  reselectBatterSnapshot: null,
  reselectBowlerSnapshot: null,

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
      // Clear both reselect snapshots once a ball is bowled
      reselectBatterSnapshot: null,
      reselectBowlerSnapshot: null,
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

    // Save snapshot before confirming so user can reselect if needed
    set({ match: updated, history: [], reselectBatterSnapshot: current })
    saveMatch(updated)
  },

  reselectBatter: () => {
    const { reselectBatterSnapshot } = get()
    if (!reselectBatterSnapshot) {
      return
    }

    // Restore the pre-selection state (pendingBatterSlot will be set, re-opening the dialog)
    set({ match: reselectBatterSnapshot, history: [], reselectBatterSnapshot: null })
    saveMatch(reselectBatterSnapshot)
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

    // Save snapshot before confirming so user can reselect if needed
    set({ match: updated, history: [], reselectBowlerSnapshot: current })
    saveMatch(updated)
  },

  reselectBowler: () => {
    const { reselectBowlerSnapshot } = get()
    if (!reselectBowlerSnapshot) {
      return
    }

    // Restore the pre-selection state (pendingBowlerChange: true), re-opening the bowler picker
    set({ match: reselectBowlerSnapshot, history: [], reselectBowlerSnapshot: null })
    saveMatch(reselectBowlerSnapshot)
  },

  swapStrike: () => {
    const current = get().match
    if (!current || current.status !== "live") {
      return
    }

    const updated: MatchState = {
      ...current,
      striker: current.nonStriker,
      nonStriker: current.striker,
      battingOrder: [current.nonStriker, current.striker],
    }

    set({ match: updated })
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
