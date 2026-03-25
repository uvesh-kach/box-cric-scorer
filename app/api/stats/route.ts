import { db } from "@/lib/db"
import { NextResponse } from "next/server"

export async function GET() {
  const matches = await db.match.findMany()

  // simple aggregation
  let runs: Record<string, number> = {}

  matches.forEach((m: any) => {
    const data = m.data

    data.events.forEach((e: any) => {
      // extend later with proper player mapping
    })
  })

  return NextResponse.json({ runs })
}