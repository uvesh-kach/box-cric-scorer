"use client"

import Link from "next/link"
import { useState } from "react"
import { useRouter } from "next/navigation"
import { ArrowLeft, Play, Swords, Target } from "lucide-react"
import { Button } from "@/components/ui/button"
import { MatchState, Player } from "@/lib/types"
import { useCreateMatchStore } from "@/store/createMatchStore"
import { useMatchStore } from "@/store/matchStore"

export default function StartMatch() {
  const router = useRouter()
  const create = useCreateMatchStore()
  const { setMatch } = useMatchStore()

  const [battingTeam, setBattingTeam] = useState<"A" | "B">("A")
  const [striker, setStriker] = useState<Player | null>(null)
  const [nonStriker, setNonStriker] = useState<Player | null>(null)
  const [bowler, setBowler] = useState<Player | null>(null)

  const battingPlayers =
    battingTeam === "A" ? create.playersA : create.playersB

  const bowlingPlayers =
    battingTeam === "A" ? create.playersB : create.playersA

  const start = () => {
    if (!striker || !nonStriker || !bowler) return
    const matchId = Date.now().toString()

    const match: MatchState = {
      id: matchId,
      seriesId: create.seriesId ?? matchId,
      teamA: create.teamA,
      teamB: create.teamB,
      battingTeam,
      firstInningsScore: null,
      target: null,
      oversPerInnings: create.overs,
      wideExtra: create.wideExtra,
      noBallExtra: create.noBallExtra,
      playersA: create.playersA,
      playersB: create.playersB,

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

      currentInnings: 1,
      events: [],
      inningsHistory: [],
      status: "live",
    }

    setMatch(match)
    localStorage.removeItem("saved_match")
    router.push("/match/live")
  }

  const currentBattingTeam = battingTeam === "A" ? create.teamA : create.teamB
  const currentBowlingTeam = battingTeam === "A" ? create.teamB : create.teamA
  const canStart = Boolean(striker && nonStriker && bowler)

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,#fde68a,transparent_26%),linear-gradient(180deg,#fff7ed_0%,#ffffff_45%,#f8fafc_100%)] px-3 py-4 pb-28">
      <div className="mx-auto max-w-3xl space-y-4">
        <section className="rounded-[28px] border border-amber-200 bg-white/90 p-4 shadow-sm backdrop-blur">
          <div className="space-y-2">
            <Button asChild variant="outline" size="sm" className="rounded-xl">
              <Link href="/match/create/players">
                <ArrowLeft className="size-4" />
                Players
              </Link>
            </Button>

            <div className="inline-flex items-center gap-2 rounded-full border border-amber-300 bg-amber-100 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.22em] text-amber-900">
              <Target className="size-3.5" />
              Final Setup
            </div>

            <div>
              <h1 className="text-2xl font-semibold tracking-tight text-slate-950">
                Pick who starts the match
              </h1>
              <p className="mt-1 text-sm text-slate-600">
                Choose the batting side, two openers, and the opening bowler.
              </p>
            </div>
          </div>
        </section>

        <section className="rounded-[28px] border border-slate-200 bg-white/90 p-4 shadow-sm backdrop-blur">
          <div className="mb-3 flex items-center gap-2 text-sm font-medium text-slate-800">
            <Swords className="size-4" />
            First batting team
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => {
                setBattingTeam("A")
                setStriker(null)
                setNonStriker(null)
                setBowler(null)
              }}
              className={`rounded-2xl border px-4 py-3 text-sm font-semibold transition ${
                battingTeam === "A"
                  ? "border-emerald-600 bg-emerald-600 text-white"
                  : "border-slate-300 bg-white text-slate-700"
              }`}
            >
              {create.teamA}
            </button>

            <button
              onClick={() => {
                setBattingTeam("B")
                setStriker(null)
                setNonStriker(null)
                setBowler(null)
              }}
              className={`rounded-2xl border px-4 py-3 text-sm font-semibold transition ${
                battingTeam === "B"
                  ? "border-emerald-600 bg-emerald-600 text-white"
                  : "border-slate-300 bg-white text-slate-700"
              }`}
            >
              {create.teamB}
            </button>
          </div>
        </section>

        <section className="grid gap-3 rounded-[28px] border border-slate-200 bg-white/90 p-4 shadow-sm backdrop-blur">
          <SelectionGroup
            title="Striker"
            players={battingPlayers}
            selectedId={striker?.id ?? null}
            onSelect={setStriker}
            tone="emerald"
          />

          <SelectionGroup
            title="Non-striker"
            players={battingPlayers.filter((p) => p.id !== striker?.id)}
            selectedId={nonStriker?.id ?? null}
            onSelect={setNonStriker}
            tone="emerald"
          />

          <SelectionGroup
            title="Opening bowler"
            players={bowlingPlayers}
            selectedId={bowler?.id ?? null}
            onSelect={setBowler}
            tone="blue"
          />
        </section>
      </div>

      <div className="fixed inset-x-0 bottom-0 border-t border-slate-200 bg-white/95 px-3 py-3 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3">
          <div className="min-w-0 text-sm text-slate-600">
            <div className="truncate font-medium text-slate-900">
              {currentBattingTeam} bat first | {currentBowlingTeam} bowl
            </div>
            <div>
              {canStart
                ? `${striker?.name}, ${nonStriker?.name}, ${bowler?.name}`
                : "Select striker, non-striker, and bowler"}
            </div>
          </div>

          <Button
            disabled={!canStart}
            onClick={start}
            className="h-11 rounded-2xl bg-slate-950 px-5 text-white hover:bg-slate-800"
          >
            Start match
            <Play className="size-4" />
          </Button>
        </div>
      </div>
    </div>
  )
}

function SelectionGroup({
  title,
  players,
  selectedId,
  onSelect,
  tone,
}: {
  title: string
  players: Player[]
  selectedId: string | null
  onSelect: (player: Player) => void
  tone: "emerald" | "blue"
}) {
  const selectedClass =
    tone === "emerald"
      ? "border-emerald-600 bg-emerald-600 text-white"
      : "border-blue-600 bg-blue-600 text-white"

  return (
    <div>
      <div className="mb-2 text-sm font-medium text-slate-800">{title}</div>
      <div className="flex flex-wrap gap-2">
        {players.map((p) => (
          <button
            key={p.id}
            onClick={() => onSelect(p)}
            className={`rounded-xl border px-3 py-2 text-sm font-medium transition ${
              selectedId === p.id
                ? selectedClass
                : "border-slate-300 bg-white text-slate-700"
            }`}
          >
            {p.name}
          </button>
        ))}
      </div>
    </div>
  )
}
