import { NextResponse } from "next/server"
import { db } from "@/lib/db"

export async function GET() {
  const matches = await db.match.findMany({
    orderBy: { createdAt: "desc" },
  })

  return NextResponse.json(matches)
}

export async function POST(req: Request) {
  const { teamA, teamB, overs } = await req.json()

  if (!teamA || !teamB || typeof overs !== "number") {
    return NextResponse.json(
      { error: "teamA, teamB, and overs are required" },
      { status: 400 }
    )
  }

  const match = await db.match.create({
    data: {
      teamA,
      teamB,
      overs,
      status: "live",
    },
  })

  return NextResponse.json(match, { status: 201 })
}
