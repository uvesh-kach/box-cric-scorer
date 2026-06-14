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
  /** Snapshot saved just before a wicket ball — lets user fully revert the wicket after batter selection. Cleared on next ball. */
  undoWicketSnapshot: MatchState | null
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
  /** Fully reverts the last wicket (score, dismissed player, events) when no ball has been bowled after it. */
  undoWicket: () => void
  /** Swaps striker and non-striker without recording a ball. */
  swapStrike: () => void
  startNextInnings: (setup: {
    striker: Player
    nonStriker: Player
    bowler: Player
  }) => void
  changeLiveOvers: (oversPerInnings: number) => void
  reselectOpeners: (setup: {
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
  undoWicketSnapshot: null,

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
      // If this ball is a wicket, snapshot the pre-wicket state so it can be fully undone
      // even after the new batter has been selected.
      undoWicketSnapshot: ball.isWicket ? current : null,
      // Clear reselect snapshots on every new ball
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
      // If we're undoing back past a wicket, make sure the snapshot is also cleared
      undoWicketSnapshot: null,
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

    // Save snapshot before confirming so user can reselect if needed.
    // Deliberately keep undoWicketSnapshot — it was set when the wicket ball was bowled
    // and should survive batter selection so undoWicket() can still work.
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

  undoWicket: () => {
    const { undoWicketSnapshot } = get()
    if (!undoWicketSnapshot) {
      return
    }

    // Restore the complete pre-wicket state: score, dismissed player list, striker/nonStriker,
    // events array — everything is rolled back as if the wicket never happened.
    set({
      match: undoWicketSnapshot,
      history: [],
      undoWicketSnapshot: null,
      reselectBatterSnapshot: null,
      reselectBowlerSnapshot: null,
    })
    saveMatch(undoWicketSnapshot)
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

    set({
      match: updated,
      history: [],
      undoWicketSnapshot: null,
      reselectBatterSnapshot: null,
      reselectBowlerSnapshot: null,
    })
    saveMatch(updated)
  },

  changeLiveOvers: (oversPerInnings) => {
    const current = get().match
    if (!current) {
      return
    }

    const battingPlayers = current.battingTeam === "A" ? current.playersA : current.playersB
    const isAllOut = current.wickets >= battingPlayers.length - 1

    const minimumOvers =
      current.status === "live"
        ? current.overs + 1
        : current.oversPerInnings + 1

    if (
      current.currentInnings !== 1 ||
      (current.status !== "live" && current.status !== "innings_break") ||
      isAllOut ||
      !Number.isInteger(oversPerInnings) ||
      oversPerInnings < minimumOvers
    ) {
      return
    }

    const resumesFromBreak = current.status === "innings_break"
    const updated: MatchState = {
      ...current,
      oversPerInnings,
      firstInningsScore: resumesFromBreak ? null : current.firstInningsScore,
      target: resumesFromBreak ? null : current.target,
      pendingBatterSlot: current.pendingBatterSlot,
      pendingBowlerChange: resumesFromBreak
        ? current.balls === 0 && current.events.length > 0
        : current.pendingBowlerChange,
      inningsHistory: resumesFromBreak
        ? (current.inningsHistory ?? []).filter(
            (entry) => entry.inningsNumber !== current.currentInnings
          )
        : current.inningsHistory,
      status: "live",
    }

    set({
      match: updated,
      reselectBatterSnapshot: null,
      reselectBowlerSnapshot: null,
    })
    saveMatch(updated)
  },

  reselectOpeners: ({ striker, nonStriker, bowler }) => {
    const current = get().match
    // Only allow if match is actively in early 2nd innings
    if (!current || current.status !== "live" || current.currentInnings !== 2 || current.overs > 0 || current.balls > 0) {
      return
    }

    const updated: MatchState = {
      ...current,
      striker,
      nonStriker,
      bowler,
      battingOrder: [striker, nonStriker],
      // in case we need to reset any pending states securely
      pendingBatterSlot: null,
      pendingBowlerChange: false,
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

    set({ match: updated })
    saveMatch(updated)
  },

  reset: () => {
    clearMatch()
    set({ match: null, history: [] })
  },
}))
