import { Player } from "@/lib/types"

type TeamRosterCardProps = {
  teamName: string
  teamKey: "A" | "B"
  players: Player[]
  tone: "emerald" | "blue"
}

const toneStyles = {
  emerald: {
    card: "border-emerald-200 bg-emerald-50/70",
    badge: "border-emerald-200 bg-white text-emerald-700",
    heading: "text-emerald-950",
    text: "text-emerald-900/85",
    empty: "text-emerald-700/80",
  },
  blue: {
    card: "border-blue-200 bg-blue-50/70",
    badge: "border-blue-200 bg-white text-blue-700",
    heading: "text-blue-950",
    text: "text-blue-900/85",
    empty: "text-blue-700/80",
  },
} as const

export function TeamRosterCard({
  teamName,
  teamKey,
  players,
  tone,
}: TeamRosterCardProps) {
  const styles = toneStyles[tone]

  return (
    <section className={`rounded-2xl border p-3 ${styles.card}`}>
      <div className="flex items-center justify-between gap-3">
        <div className={`min-w-0 truncate text-sm font-semibold ${styles.heading}`}>
          {teamName}
          <span className="ml-1 text-xs font-medium text-slate-500">({teamKey})</span>
        </div>
        <div
          className={`inline-flex h-6 min-w-6 items-center justify-center rounded-full border px-2 text-xs font-semibold ${styles.badge}`}
        >
          {players.length}
        </div>
      </div>

      <div className="mt-2 text-xs leading-5">
        {players.length === 0 ? (
          <span className={styles.empty}>No players selected</span>
        ) : (
          <span className={styles.text}>
            {players.map((player, index) => (
              <span key={player.id}>
                {index > 0 ? ", " : ""}
                {player.name}
              </span>
            ))}
          </span>
        )}
      </div>
    </section>
  )
}
