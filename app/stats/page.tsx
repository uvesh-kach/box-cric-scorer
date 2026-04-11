"use client"

import { type ReactNode, useMemo, useState, useSyncExternalStore } from "react"
import { CircleDot, Target } from "lucide-react"
import {
  getCompletedMatchesStorageKey,
  loadCompletedMatches,
  subscribeToCompletedMatches,
} from "@/lib/storage"
import {
  calculateOverallPlayerStats,
  formatBestBowling,
  getBattingAverage,
  getBattingStrikeRate,
  getBowlingAverage,
  getBowlingEconomy,
  getBowlingStrikeRate,
  type BattingLeaderboardEntry,
  type BowlingLeaderboardEntry,
} from "@/lib/stats"
import { MatchState } from "@/lib/types"

type LeaderboardLimit = 5 | 10

type StatCardRow = {
  id: string
  name: string
  primaryValue: string
  secondaryValue: string
  tertiaryValue: string
  meta?: string
}

type StatCardData = {
  key: string
  title: string
  subtitle: string
  primaryLabel: string
  secondaryLabel: string
  tertiaryLabel: string
  emptyText: string
  rows: StatCardRow[]
}

let completedMatchesSnapshotCache:
  | { raw: string | null; value: MatchState[] }
  | undefined

export default function StatsPage() {
  const [leaderboardLimit, setLeaderboardLimit] = useState<LeaderboardLimit>(5)
  const completedMatches = useSyncExternalStore(
    subscribeToCompletedMatches,
    loadCompletedMatchesSnapshot,
    getCompletedMatchesServerSnapshot
  )

  const overallStats = useMemo(
    () => calculateOverallPlayerStats(completedMatches ?? []),
    [completedMatches]
  )

  const battingCards = useMemo(
    () => buildBattingCards(overallStats.battingLeaders, leaderboardLimit),
    [overallStats.battingLeaders, leaderboardLimit]
  )
  const bowlingCards = useMemo(
    () => buildBowlingCards(overallStats.bowlingLeaders, leaderboardLimit),
    [overallStats.bowlingLeaders, leaderboardLimit]
  )

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,#fde68a,transparent_26%),linear-gradient(180deg,#fff7ed_0%,#ffffff_45%,#f8fafc_100%)] px-3 py-4 pb-12">
      <div className="mx-auto max-w-6xl space-y-4">
        <section className="rounded-[28px] border border-amber-200 bg-white/90 p-4 shadow-sm backdrop-blur">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-amber-300 bg-amber-100 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.22em] text-amber-900">
                Overall Stats
              </div>
              <h1 className="mt-2 text-2xl font-semibold tracking-tight text-slate-950">
                Player leaderboards
              </h1>
              <p className="mt-1 text-sm text-slate-500">
                Split into separate batting and bowling tables for each stat.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-1">
              {[5, 10].map((limit) => (
                <button
                  key={limit}
                  onClick={() => setLeaderboardLimit(limit as LeaderboardLimit)}
                  className={`rounded-xl px-4 py-2 text-sm font-medium transition ${
                    leaderboardLimit === limit
                      ? "bg-slate-900 text-white shadow-sm"
                      : "text-slate-600"
                  }`}
                >
                  Top {limit}
                </button>
              ))}
            </div>
          </div>

          {completedMatches !== null && (
            <div className="mt-3 text-sm text-slate-500">
              Across {overallStats.completedMatches} completed{" "}
              {overallStats.completedMatches === 1 ? "match" : "matches"} and{" "}
              {overallStats.playerCount} players.
            </div>
          )}
        </section>

        {completedMatches === null ? (
          <div className="space-y-4">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="h-56 animate-pulse rounded-[28px] border border-slate-200 bg-white/90"
              />
            ))}
          </div>
        ) : completedMatches.length === 0 ? (
          <section className="rounded-[28px] border border-slate-200 bg-white/90 px-4 py-10 text-center shadow-sm backdrop-blur">
            <div className="text-lg font-semibold text-slate-900">No stats yet</div>
            <p className="mt-2 text-sm text-slate-500">
              Finish a few matches and the player leaderboards will show up here.
            </p>
          </section>
        ) : (
          <>
            <StatsSection
              title="Batting Stats"
              subtitle="Runs, strike rate, average, boundaries, high scores, and milestones."
              icon={<Target className="size-4 text-amber-600" />}
              accent="amber"
              cards={battingCards}
            />
            <StatsSection
              title="Bowling Stats"
              subtitle="Wickets, control, strike metrics, best figures, and haul counts."
              icon={<CircleDot className="size-4 text-sky-600" />}
              accent="sky"
              cards={bowlingCards}
            />
          </>
        )}
      </div>
    </div>
  )
}

function StatsSection({
  title,
  subtitle,
  icon,
  accent,
  cards,
}: {
  title: string
  subtitle: string
  icon: ReactNode
  accent: "amber" | "sky"
  cards: StatCardData[]
}) {
  return (
    <section
      className={`rounded-[28px] border bg-white/90 p-4 shadow-sm backdrop-blur ${
        accent === "amber" ? "border-amber-200" : "border-sky-200"
      }`}
    >
      <div className="flex items-start gap-2">
        <div className="mt-0.5">{icon}</div>
        <div>
          <div className="text-sm font-semibold text-slate-900">{title}</div>
          <div className="mt-1 text-sm text-slate-500">{subtitle}</div>
        </div>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        {cards.map((card) => (
          <StatCard key={card.key} card={card} accent={accent} />
        ))}
      </div>
    </section>
  )
}

function StatCard({
  card,
  accent,
}: {
  card: StatCardData
  accent: "amber" | "sky"
}) {
  const accentClass =
    accent === "amber"
      ? "border-amber-200 bg-amber-50/40"
      : "border-sky-200 bg-sky-50/40"

  return (
    <div className={`rounded-3xl border p-4 ${accentClass}`}>
      <div>
        <div className="text-base font-semibold text-slate-900">{card.title}</div>
        <div className="mt-1 text-sm text-slate-500">{card.subtitle}</div>
      </div>

      {card.rows.length > 0 ? (
        <div className="mt-4 space-y-2">
          <div className="grid grid-cols-[2.5rem_minmax(0,1fr)_5rem_5rem_5.5rem] gap-2 rounded-2xl bg-white/80 px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">
            <div>Rank</div>
            <div>Player</div>
            <div className="text-right">{card.primaryLabel}</div>
            <div className="text-right">{card.secondaryLabel}</div>
            <div className="text-right">{card.tertiaryLabel}</div>
          </div>

          {card.rows.map((row, index) => (
            <div
              key={row.id}
              className="grid grid-cols-[2.5rem_minmax(0,1fr)_5rem_5rem_5.5rem] gap-2 rounded-2xl border border-white/80 bg-white/90 px-3 py-3 text-sm"
            >
              <div className="flex items-center font-semibold text-slate-500">
                #{index + 1}
              </div>
              <div className="truncate font-semibold text-slate-900">{row.name}</div>
              <div className="text-right font-semibold text-slate-900">
                {row.primaryValue}
              </div>
              <div className="text-right font-semibold text-slate-700">
                {row.secondaryValue}
              </div>
              <div className="text-right font-semibold text-slate-700">
                {row.tertiaryValue}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="mt-4 rounded-2xl border border-dashed border-slate-300 bg-white/70 px-4 py-6 text-sm text-slate-500">
          {card.emptyText}
        </div>
      )}
    </div>
  )
}

function loadCompletedMatchesSnapshot() {
  const raw = window.localStorage.getItem(getCompletedMatchesStorageKey())

  if (completedMatchesSnapshotCache?.raw === raw) {
    return completedMatchesSnapshotCache.value
  }

  const value = loadCompletedMatches()
  completedMatchesSnapshotCache = { raw, value }
  return value
}

function getCompletedMatchesServerSnapshot(): MatchState[] | null {
  return null
}

function buildBattingCards(
  entries: BattingLeaderboardEntry[],
  limit: LeaderboardLimit
): StatCardData[] {
  return [
    {
      key: "runs",
      title: "Most Runs",
      subtitle: "Primary run-scoring leaderboard.",
      primaryLabel: "Runs",
      secondaryLabel: "SR",
      tertiaryLabel: "HS",
      emptyText: "No batting runs recorded yet.",
      rows: sortDescending(entries, (entry) => entry.runs, (entry) => entry.highScore)
        .slice(0, limit)
        .map((entry) => ({
          id: entry.player.id,
          name: entry.player.name,
          primaryValue: String(entry.runs),
          secondaryValue: formatRate(getBattingStrikeRate(entry)),
          tertiaryValue: String(entry.highScore),
          meta: `${entry.innings} inns • HS ${entry.highScore}`,
        })),
    },
    {
      key: "strike-rate",
      title: "Best Strike Rate",
      subtitle: "Runs scored per 100 balls faced.",
      primaryLabel: "SR",
      secondaryLabel: "Runs",
      tertiaryLabel: "Balls",
      emptyText: "No strike-rate data available yet.",
      rows: sortDescending(entries.filter((entry) => entry.balls > 0), getBattingStrikeRate, (entry) => entry.runs)
        .slice(0, limit)
        .map((entry) => ({
          id: entry.player.id,
          name: entry.player.name,
          primaryValue: formatRate(getBattingStrikeRate(entry)),
          secondaryValue: String(entry.runs),
          tertiaryValue: String(entry.balls),
          meta: `${entry.balls} balls • HS ${entry.highScore}`,
        })),
    },
    {
      key: "average",
      title: "Best Average",
      subtitle: "Runs divided by times dismissed.",
      primaryLabel: "Avg",
      secondaryLabel: "Runs",
      tertiaryLabel: "Outs",
      emptyText: "No batting-average data available yet.",
      rows: sortDescending(
        entries.filter((entry) => getBattingAverage(entry) !== null),
        (entry) => getBattingAverage(entry) ?? 0,
        (entry) => entry.runs
      )
        .slice(0, limit)
        .map((entry) => ({
          id: entry.player.id,
          name: entry.player.name,
          primaryValue: formatRate(getBattingAverage(entry) ?? 0),
          secondaryValue: String(entry.runs),
          tertiaryValue: String(entry.outs),
          meta: `${entry.outs} outs • ${entry.innings} inns`,
        })),
    },
    {
      key: "fours",
      title: "Most Fours",
      subtitle: "Boundary count from fours.",
      primaryLabel: "4s",
      secondaryLabel: "Runs",
      tertiaryLabel: "HS",
      emptyText: "No fours recorded yet.",
      rows: sortDescending(entries.filter((entry) => entry.fours > 0), (entry) => entry.fours, (entry) => entry.runs)
        .slice(0, limit)
        .map((entry) => ({
          id: entry.player.id,
          name: entry.player.name,
          primaryValue: String(entry.fours),
          secondaryValue: String(entry.runs),
          tertiaryValue: String(entry.highScore),
          meta: `SR ${formatRate(getBattingStrikeRate(entry))} • HS ${entry.highScore}`,
        })),
    },
    {
      key: "sixes",
      title: "Most Sixes",
      subtitle: "Maximums cleared over the rope.",
      primaryLabel: "6s",
      secondaryLabel: "Runs",
      tertiaryLabel: "HS",
      emptyText: "No sixes recorded yet.",
      rows: sortDescending(entries.filter((entry) => entry.sixes > 0), (entry) => entry.sixes, (entry) => entry.runs)
        .slice(0, limit)
        .map((entry) => ({
          id: entry.player.id,
          name: entry.player.name,
          primaryValue: String(entry.sixes),
          secondaryValue: String(entry.runs),
          tertiaryValue: String(entry.highScore),
          meta: `SR ${formatRate(getBattingStrikeRate(entry))} • HS ${entry.highScore}`,
        })),
    },
    {
      key: "high-score",
      title: "Highest Scores",
      subtitle: "Best score in a single innings.",
      primaryLabel: "HS",
      secondaryLabel: "Runs",
      tertiaryLabel: "100s",
      emptyText: "No high-score data available yet.",
      rows: sortDescending(entries.filter((entry) => entry.highScore > 0), (entry) => entry.highScore, (entry) => entry.runs)
        .slice(0, limit)
        .map((entry) => ({
          id: entry.player.id,
          name: entry.player.name,
          primaryValue: String(entry.highScore),
          secondaryValue: String(entry.runs),
          tertiaryValue: String(entry.hundreds),
          meta: `${entry.fifties} 50s • ${entry.hundreds} 100s`,
        })),
    },
    {
      key: "fifties",
      title: "Most Fifties",
      subtitle: "Half-centuries across completed matches.",
      primaryLabel: "50s",
      secondaryLabel: "HS",
      tertiaryLabel: "Runs",
      emptyText: "No half-centuries recorded yet.",
      rows: sortDescending(entries.filter((entry) => entry.fifties > 0), (entry) => entry.fifties, (entry) => entry.highScore)
        .slice(0, limit)
        .map((entry) => ({
          id: entry.player.id,
          name: entry.player.name,
          primaryValue: String(entry.fifties),
          secondaryValue: String(entry.highScore),
          tertiaryValue: String(entry.runs),
          meta: `${entry.runs} runs • ${entry.innings} inns`,
        })),
    },
    {
      key: "hundreds",
      title: "Most Hundreds",
      subtitle: "Centuries across completed matches.",
      primaryLabel: "100s",
      secondaryLabel: "HS",
      tertiaryLabel: "Runs",
      emptyText: "No centuries recorded yet.",
      rows: sortDescending(entries.filter((entry) => entry.hundreds > 0), (entry) => entry.hundreds, (entry) => entry.highScore)
        .slice(0, limit)
        .map((entry) => ({
          id: entry.player.id,
          name: entry.player.name,
          primaryValue: String(entry.hundreds),
          secondaryValue: String(entry.highScore),
          tertiaryValue: String(entry.runs),
          meta: `${entry.runs} runs • ${entry.innings} inns`,
        })),
    },
  ]
}

function buildBowlingCards(
  entries: BowlingLeaderboardEntry[],
  limit: LeaderboardLimit
): StatCardData[] {
  return [
    {
      key: "wickets",
      title: "Most Wickets",
      subtitle: "Primary wicket-taking leaderboard.",
      primaryLabel: "Wkts",
      secondaryLabel: "Econ",
      tertiaryLabel: "BBI",
      emptyText: "No wickets recorded yet.",
      rows: sortDescending(entries.filter((entry) => entry.wickets > 0), (entry) => entry.wickets, (entry) => -getBowlingEconomy(entry))
        .slice(0, limit)
        .map((entry) => ({
          id: entry.player.id,
          name: entry.player.name,
          primaryValue: String(entry.wickets),
          secondaryValue: formatRate(getBowlingEconomy(entry)),
          tertiaryValue: formatBestBowling(entry),
          meta: `${formatOvers(entry.balls)} overs • ${formatBestBowling(entry)} best`,
        })),
    },
    {
      key: "economy",
      title: "Best Economy",
      subtitle: "Runs conceded per over.",
      primaryLabel: "Econ",
      secondaryLabel: "Wkts",
      tertiaryLabel: "Overs",
      emptyText: "No economy-rate data available yet.",
      rows: sortAscending(entries.filter((entry) => entry.balls > 0), getBowlingEconomy, (entry) => -entry.wickets)
        .slice(0, limit)
        .map((entry) => ({
          id: entry.player.id,
          name: entry.player.name,
          primaryValue: formatRate(getBowlingEconomy(entry)),
          secondaryValue: String(entry.wickets),
          tertiaryValue: formatOvers(entry.balls),
          meta: `${formatOvers(entry.balls)} overs • ${entry.runs} runs`,
        })),
    },
    {
      key: "bowling-average",
      title: "Best Bowling Average",
      subtitle: "Runs conceded divided by wickets taken.",
      primaryLabel: "Avg",
      secondaryLabel: "Wkts",
      tertiaryLabel: "Runs",
      emptyText: "No bowling-average data available yet.",
      rows: sortAscending(
        entries.filter((entry) => getBowlingAverage(entry) !== null),
        (entry) => getBowlingAverage(entry) ?? 0,
        (entry) => -entry.wickets
      )
        .slice(0, limit)
        .map((entry) => ({
          id: entry.player.id,
          name: entry.player.name,
          primaryValue: formatRate(getBowlingAverage(entry) ?? 0),
          secondaryValue: String(entry.wickets),
          tertiaryValue: String(entry.runs),
          meta: `${entry.runs} runs • ${formatOvers(entry.balls)} overs`,
        })),
    },
    {
      key: "bowling-strike-rate",
      title: "Best Bowling Strike Rate",
      subtitle: "Balls bowled per wicket taken.",
      primaryLabel: "SR",
      secondaryLabel: "Wkts",
      tertiaryLabel: "BBI",
      emptyText: "No bowling strike-rate data available yet.",
      rows: sortAscending(entries.filter((entry) => entry.wickets > 0), getBowlingStrikeRate, (entry) => -entry.wickets)
        .slice(0, limit)
        .map((entry) => ({
          id: entry.player.id,
          name: entry.player.name,
          primaryValue: formatRate(getBowlingStrikeRate(entry)),
          secondaryValue: String(entry.wickets),
          tertiaryValue: formatBestBowling(entry),
          meta: `${entry.balls} balls • ${formatBestBowling(entry)} best`,
        })),
    },
    {
      key: "best-bowling",
      title: "Best Bowling In Innings",
      subtitle: "Top single-innings bowling figures.",
      primaryLabel: "BBI",
      secondaryLabel: "Wkts",
      tertiaryLabel: "Overs",
      emptyText: "No best-bowling figures yet.",
      rows: [...entries]
        .filter((entry) => entry.bestBowlingWickets > 0)
        .sort((left, right) => {
          if (right.bestBowlingWickets !== left.bestBowlingWickets) {
            return right.bestBowlingWickets - left.bestBowlingWickets
          }

          if (left.bestBowlingRuns !== right.bestBowlingRuns) {
            return left.bestBowlingRuns - right.bestBowlingRuns
          }

          return right.wickets - left.wickets
        })
        .slice(0, limit)
        .map((entry) => ({
          id: entry.player.id,
          name: entry.player.name,
          primaryValue: formatBestBowling(entry),
          secondaryValue: String(entry.wickets),
          tertiaryValue: formatOvers(entry.balls),
          meta: `${formatOvers(entry.balls)} overs overall`,
        })),
    },
    {
      key: "four-wicket-hauls",
      title: "Most 4W Hauls",
      subtitle: "Times a bowler took exactly four wickets.",
      primaryLabel: "4w",
      secondaryLabel: "BBI",
      tertiaryLabel: "Wkts",
      emptyText: "No four-wicket hauls yet.",
      rows: sortDescending(entries.filter((entry) => entry.fourWicketHauls > 0), (entry) => entry.fourWicketHauls, (entry) => entry.wickets)
        .slice(0, limit)
        .map((entry) => ({
          id: entry.player.id,
          name: entry.player.name,
          primaryValue: String(entry.fourWicketHauls),
          secondaryValue: formatBestBowling(entry),
          tertiaryValue: String(entry.wickets),
          meta: `${entry.wickets} wickets overall`,
        })),
    },
    {
      key: "five-wicket-hauls",
      title: "Most 5W Hauls",
      subtitle: "Times a bowler took five or more wickets.",
      primaryLabel: "5w",
      secondaryLabel: "BBI",
      tertiaryLabel: "Wkts",
      emptyText: "No five-wicket hauls yet.",
      rows: sortDescending(entries.filter((entry) => entry.fiveWicketHauls > 0), (entry) => entry.fiveWicketHauls, (entry) => entry.wickets)
        .slice(0, limit)
        .map((entry) => ({
          id: entry.player.id,
          name: entry.player.name,
          primaryValue: String(entry.fiveWicketHauls),
          secondaryValue: formatBestBowling(entry),
          tertiaryValue: String(entry.wickets),
          meta: `${entry.wickets} wickets overall`,
        })),
    },
  ]
}

function sortDescending<T>(
  values: T[],
  primary: (value: T) => number,
  secondary?: (value: T) => number
) {
  return [...values].sort((left, right) => {
    const primaryDiff = primary(right) - primary(left)

    if (primaryDiff !== 0) {
      return primaryDiff
    }

    if (secondary) {
      return secondary(right) - secondary(left)
    }

    return 0
  })
}

function sortAscending<T>(
  values: T[],
  primary: (value: T) => number,
  secondary?: (value: T) => number
) {
  return [...values].sort((left, right) => {
    const primaryDiff = primary(left) - primary(right)

    if (primaryDiff !== 0) {
      return primaryDiff
    }

    if (secondary) {
      return secondary(left) - secondary(right)
    }

    return 0
  })
}

function formatOvers(balls: number) {
  return `${Math.floor(balls / 6)}.${balls % 6}`
}

function formatRate(value: number) {
  return value.toFixed(2)
}
