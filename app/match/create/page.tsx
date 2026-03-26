"use client"

import Link from "next/link"
import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { ArrowLeft, ArrowRight, Check, Settings2, Trophy } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useCreateMatchStore } from "@/store/createMatchStore"

export default function CreateMatch() {
  const router = useRouter()
  const { teamA, teamB, overs, wideExtra, noBallExtra, seriesId, setConfig } =
    useCreateMatchStore()

  useEffect(() => {
    if (seriesId) {
      setConfig({ seriesId: null })
    }
  }, [seriesId, setConfig])

  const canContinue = teamA.trim() && teamB.trim() && overs > 0

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,#fde68a,transparent_26%),linear-gradient(180deg,#fff7ed_0%,#ffffff_45%,#f8fafc_100%)] px-3 py-4 pb-28">
      <div className="mx-auto max-w-3xl space-y-4">
        <section className="rounded-[28px] border border-amber-200 bg-white/90 p-4 shadow-sm backdrop-blur">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-2">
              <Button asChild variant="outline" size="sm" className="rounded-xl">
                <Link href="/">
                  <ArrowLeft className="size-4" />
                  Dashboard
                </Link>
              </Button>

              <div className="inline-flex items-center gap-2 rounded-full border border-amber-300 bg-amber-100 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.22em] text-amber-900">
                <Trophy className="size-3.5" />
                Match Setup
              </div>

              <div>
                <h1 className="text-2xl font-semibold tracking-tight text-slate-950">
                  Create a match in one pass
                </h1>
                <p className="mt-1 text-sm text-slate-600">
                  Set teams, overs, and basic rules here. Player selection comes next.
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-right text-sm text-slate-600">
              <div className="text-[11px] uppercase tracking-[0.18em] text-slate-400">
                Overs
              </div>
              <div className="text-2xl font-semibold text-slate-950">{overs}</div>
            </div>
          </div>
        </section>

        <section className="rounded-[28px] border border-slate-200 bg-white/90 p-4 shadow-sm backdrop-blur">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-2">
              <span className="text-sm font-medium text-slate-700">Team A</span>
              <input
                placeholder="Team A"
                value={teamA}
                onChange={(e) => setConfig({ teamA: e.target.value })}
                className="h-12 w-full rounded-2xl border border-slate-300 bg-white px-4 text-sm outline-none transition focus:border-amber-500"
              />
            </label>

            <label className="space-y-2">
              <span className="text-sm font-medium text-slate-700">Team B</span>
              <input
                placeholder="Team B"
                value={teamB}
                onChange={(e) => setConfig({ teamB: e.target.value })}
                className="h-12 w-full rounded-2xl border border-slate-300 bg-white px-4 text-sm outline-none transition focus:border-amber-500"
              />
            </label>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3">
              <div className="mb-2 flex items-center gap-2 text-sm font-medium text-slate-800">
                <Settings2 className="size-4" />
                Match rules
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm text-slate-600">Overs per innings</span>
                <input
                  type="number"
                  min={1}
                  value={overs}
                  onChange={(e) => setConfig({ overs: Number(e.target.value) || 0 })}
                  className="h-11 w-24 rounded-xl border border-slate-300 bg-white px-3 text-sm outline-none transition focus:border-amber-500"
                />
              </div>
            </div>

            <div className="grid gap-2">
              <label className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={wideExtra}
                  onChange={(e) => setConfig({ wideExtra: e.target.checked })}
                  className="size-4 rounded"
                />
                <span>Wide gives extra run</span>
              </label>

              <label className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={noBallExtra}
                  onChange={(e) => setConfig({ noBallExtra: e.target.checked })}
                  className="size-4 rounded"
                />
                <span>No ball gives extra run</span>
              </label>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600">
              <Check className="size-3.5 text-emerald-600" />
              Teams first, players next
            </div>
            <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600">
              <Check className="size-3.5 text-emerald-600" />
              Same functionality, less setup friction
            </div>
          </div>
        </section>
      </div>

      <div className="fixed inset-x-0 bottom-0 border-t border-slate-200 bg-white/95 px-3 py-3 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3">
          <div className="min-w-0 text-sm text-slate-600">
            <div className="truncate font-medium text-slate-900">
              {teamA || "Team A"} vs {teamB || "Team B"}
            </div>
            <div>{overs > 0 ? `${overs} overs per innings` : "Set overs to continue"}</div>
          </div>

          <Button
            onClick={() => router.push("/match/create/players")}
            disabled={!canContinue}
            className="h-11 rounded-2xl bg-slate-950 px-5 text-white hover:bg-slate-800"
          >
            Players
            <ArrowRight className="size-4" />
          </Button>
        </div>
      </div>
    </div>
  )
}
