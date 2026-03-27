import Link from "next/link"

export default function DashboardPage() {
  return (
    <div className="space-y-4 p-4">
      <h1 className="text-2xl font-bold">Dashboard</h1>
      <p>Welcome to Box Cric Scorer. Use actions below to manage matches.</p>

      <div className="grid gap-2 sm:grid-cols-2">
        <Link
          href="/match/create"
          className="rounded-xl border bg-slate-900 px-4 py-3 text-center text-sm font-medium text-white"
        >
          Start new match
        </Link>
        <Link
          href="/history"
          className="rounded-xl border px-4 py-3 text-center text-sm font-medium"
        >
          Match history
        </Link>
      </div>
    </div>
  )
}
