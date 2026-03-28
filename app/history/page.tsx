"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { MatchState } from "@/lib/types";
import { loadCompletedMatches } from "@/lib/storage";
import { getMatchResultSummary } from "@/lib/match-summary";
import { X } from "lucide-react";

export default function HistoryPage() {
   const [completedMatches, setCompletedMatches] = useState<MatchState[]>([]);

   useEffect(() => {
      setCompletedMatches(loadCompletedMatches());
   }, []);

   if (completedMatches.length === 0) {
      return (
         <div className="p-4">
            <h1 className="text-2xl font-semibold">Match history</h1>
            <p className="mt-3 text-slate-500">No completed matches yet.</p>
            <Link
               className="mt-4 inline-block rounded-lg border bg-slate-900 px-4 py-2 text-sm font-medium text-white"
               href="/dashboard"
            >
               Back to dashboard
            </Link>
         </div>
      );
   }

   return (
      <div className="p-4">
         <div className="flex items-center justify-between">
            <h1 className="text-2xl font-semibold">Match history</h1>
            <Link href="/">
               <X />
            </Link>
         </div>
         <div className="mt-4 space-y-3">
            {completedMatches.map((match) => {
               const summary = getMatchResultSummary(match);

               return (
                  <Link
                     key={match.id}
                     href={`/history/${match.id}`}
                     className="block rounded-2xl border p-4 transition hover:shadow-lg"
                  >
                     <div className="flex items-center justify-between">
                        <div className="text-lg font-semibold">
                           {match.teamA} vs {match.teamB}
                        </div>
                        <div className="text-xs uppercase text-slate-500">{match.status}</div>
                     </div>
                     <div className="mt-1 text-sm font-medium text-slate-800">{summary.headline}</div>
                     {summary.detail && <div className="text-sm text-slate-500">{summary.detail}</div>}
                     <div className="mt-2 text-xs text-slate-400">Completed match data</div>
                  </Link>
               );
            })}
         </div>
      </div>
   );
}
