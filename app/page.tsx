"use client"

import { useRouter } from "next/navigation"
import { Users, BarChart3, History, PlusCircle } from "lucide-react"

const actions = [
  {
    title: "Create Match",
    description: "Start scoring quickly",
    icon: PlusCircle,
    path: "/match/create",
  },
  {
    title: "Players",
    description: "Manage players",
    icon: Users,
    path: "/players",
  },
  {
    title: "Stats",
    description: "Leaderboard & performance",
    icon: BarChart3,
    path: "/stats",
  },
  {
    title: "History",
    description: "Matches & series",
    icon: History,
    path: "/history",
  },
]

export default function Dashboard() {
  const router = useRouter()

  return (
    <div className="p-3 space-y-4">

      {/* Header */}
      <div>
        <h1 className="text-xl font-semibold">Box Cricket Scorer</h1>
        <p className="text-sm text-muted-foreground">
          Quick actions
        </p>
      </div>

      {/* Action Grid */}
      <div className="grid grid-cols-2 gap-3">
        {actions.map((item) => {
          const Icon = item.icon

          return (
            <button
              key={item.title}
              onClick={() => router.push(item.path)}
              className="border rounded-lg p-3 text-left hover:bg-muted transition"
            >
              <div className="flex items-center gap-2 mb-2">
                <Icon size={18} />
                <span className="font-medium">{item.title}</span>
              </div>

              <p className="text-xs text-muted-foreground">
                {item.description}
              </p>
            </button>
          )
        })}
      </div>

      {/* Quick Info (optional later) */}
      <div className="border rounded-lg p-3 text-sm">
        <div className="font-medium mb-1">Tip</div>
        <div className="text-muted-foreground text-xs">
          Start a match with minimal setup and add players on the go.
        </div>
      </div>

    </div>
  )
}