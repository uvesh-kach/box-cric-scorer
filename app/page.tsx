"use client"


import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import {
  ArrowRight,
  BarChart3,
  History,
  PlusCircle,
  Users,
  PlayCircle,
} from "lucide-react"

import { loadCompletedMatches, syncCompletedMatch } from "@/lib/storage"
import { useCreateMatchStore } from "@/store/createMatchStore"
import { Player } from "@/lib/types"

const actions = [
  {
    title: "Create Match",
    description: "Start a fresh game and move straight into scoring.",
    icon: PlusCircle,
    path: "/match/create",
    accent: "from-amber-400 via-orange-400 to-rose-400",
    iconBg: "bg-slate-950 text-white",
  },
  {
    title: "Players",
    description: "Add, edit, and organize your regular squad quickly.",
    icon: Users,
    path: "/players",
    accent: "from-emerald-400 via-teal-400 to-cyan-400",
    iconBg: "bg-emerald-600 text-white",
  },
  {
    title: "Stats",
    description: "See performances, leaders, and match trends at a glance.",
    icon: BarChart3,
    path: "/stats",
    accent: "from-sky-400 via-blue-400 to-indigo-400",
    iconBg: "bg-blue-600 text-white",
  },
  {
    title: "History",
    description: "Jump back into previous matches and saved scorecards.",
    icon: History,
    path: "/history",
    accent: "from-violet-400 via-fuchsia-400 to-pink-400",
    iconBg: "bg-violet-600 text-white",
  },
]

export default function Dashboard() {
  const router = useRouter()
  const { setConfig, setPlayers } = useCreateMatchStore()
  const [savedMatch, setSavedMatch] = useState<{
    seriesId?: string | null
    teamA?: string
    teamB?: string
    overs?: number
    wideExtra?: boolean
    noBallExtra?: boolean
    playersA?: Player[]
    playersB?: Player[]
  } | null>(null)

  useEffect(() => {
    const data = localStorage.getItem("saved_match")
    if (data) {
      try {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setSavedMatch(JSON.parse(data))
      } catch {
        // Ignore parse errors
      }
    }
  }, [])

  const continueSavedMatch = () => {
    if (savedMatch) {
      setConfig({
        seriesId: savedMatch.seriesId || null,
        teamA: savedMatch.teamA || "",
        teamB: savedMatch.teamB || "",
        overs: savedMatch.overs || 8,
        wideExtra: savedMatch.wideExtra ?? true,
        noBallExtra: savedMatch.noBallExtra ?? false,
      })
      setPlayers("A", savedMatch.playersA || [])
      setPlayers("B", savedMatch.playersB || [])
      router.push("/match/create/players")
    }
  }

  useEffect(() => {
    const retrySyncs = async () => {
      const matches = loadCompletedMatches()
      const failedMatches = matches.filter(
        (m) => m.syncStatus === "failed" || m.syncStatus === "pending"
      )
      
      for (const match of failedMatches) {
        await syncCompletedMatch(match)
      }
    }

    void retrySyncs()
  }, [])

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,#fde68a,transparent_28%),linear-gradient(180deg,#fff7ed_0%,#ffffff_45%,#f8fafc_100%)] px-3 py-4">
      <div className="mx-auto max-w-5xl space-y-4">
        <section className="overflow-hidden rounded-[28px] border border-amber-200 bg-white/90 shadow-sm backdrop-blur">
          <div className="bg-gradient-to-r from-slate-950 via-slate-900 to-slate-800 px-5 py-6 text-white">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.22em] text-white/80">
              Box Cricket
            </div>
            <h1 className="max-w-xl text-3xl font-semibold tracking-tight">
              Score faster. Switch screens less.
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-300">
              Everything important is one tap away, whether you&apos;re starting
              a match, managing players, or revisiting past games.
            </p>
          </div>

          {savedMatch && (
            <div className="border-t border-slate-200/50 bg-slate-50/50 p-4">
              <button
                onClick={continueSavedMatch}
                className="group flex w-full items-center justify-between overflow-hidden rounded-2xl border border-amber-200 bg-white p-3 text-left shadow-sm transition hover:border-amber-300 hover:shadow-md"
              >
                <div className="flex items-center gap-3">
                  <div className="flex size-10 items-center justify-center rounded-xl bg-amber-100 text-amber-600">
                    <PlayCircle className="size-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">
                      Continue Saved Match
                    </h3>
                    <p className="text-xs text-slate-500">
                      {savedMatch.teamA || "Team A"} vs {savedMatch.teamB || "Team B"}
                    </p>
                  </div>
                </div>
                <div className="flex size-8 items-center justify-center rounded-full border border-slate-200 text-slate-400 transition group-hover:border-slate-300 group-hover:text-slate-900">
                  <ArrowRight className="size-4" />
                </div>
              </button>
            </div>
          )}

          <div className="grid gap-3 p-3 sm:grid-cols-2">
            {actions.map((item) => {
              const Icon = item.icon

              return (
                <button
                  key={item.title}
                  onClick={() => router.push(item.path)}
                  className="group overflow-hidden rounded-3xl border border-slate-200 bg-white text-left shadow-sm transition hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md"
                >
                  <div className={`h-1.5 w-full bg-gradient-to-r ${item.accent}`} />

                  <div className="space-y-4 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div
                        className={`flex size-11 items-center justify-center rounded-2xl ${item.iconBg}`}
                      >
                        <Icon className="size-5" />
                      </div>

                      <div className="flex size-9 items-center justify-center rounded-full border border-slate-200 text-slate-500 transition group-hover:border-slate-300 group-hover:text-slate-900">
                        <ArrowRight className="size-4 transition group-hover:translate-x-0.5" />
                      </div>
                    </div>

                    <div>
                      <h2 className="text-lg font-semibold text-slate-950">
                        {item.title}
                      </h2>
                      <p className="mt-1 text-sm leading-6 text-slate-600">
                        {item.description}
                      </p>
                    </div>
                  </div>
                </button>
              )
            })}
          </div>
        </section>
      </div>
    </div>
  )
}
