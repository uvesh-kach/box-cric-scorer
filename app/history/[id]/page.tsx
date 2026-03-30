"use client"

import { useEffect, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import Link from "next/link"
import { MatchState } from "@/lib/types"
import MatchSummaryView from "@/components/match-summary-view"
import { loadCompletedMatchById } from "@/lib/storage"

export default function HistoryMatchDetailPage() {
  const params = useParams() as { id?: string }
  const router = useRouter()
  const [match, setMatch] = useState<MatchState | null>(null)

  useEffect(() => {
    if (!params.id) {
      return
    }

    const found = loadCompletedMatchById(params.id)
    if (!found) {
      setMatch(null)
      return
    }

    setMatch(found)
  }, [params.id])

  if (!params.id) {
    return (
      <div className="p-4">
        <p>Match ID missing.</p>
        <Link href="/history" className="mt-2 inline-block text-slate-700 underline">
          Back to history
        </Link>
      </div>
    )
  }

  if (!match) {
    return (
      <div className="p-4">
        <p>No match found.</p>
        <button
          onClick={() => router.push("/history")}
          className="mt-2 rounded-lg border px-3 py-2 text-sm"
        >
          Back to history
        </button>
      </div>
    )
  }

  return (
    <div className="p-4">
      <MatchSummaryView
        match={match}
        headerSubtitle="Completed match details"
        headerAction={
          <Link href="/history" className="rounded-lg border px-3 py-2 text-sm">
            Back to history
          </Link>
        }
      />
    </div>
  )
}
