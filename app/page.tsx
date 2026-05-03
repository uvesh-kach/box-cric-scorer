"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import {
  ArrowRight,
  BarChart3,
  History,
  PlusCircle,
  Users,
} from "lucide-react"

import { loadCompletedMatches, syncCompletedMatch } from "@/lib/storage"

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
