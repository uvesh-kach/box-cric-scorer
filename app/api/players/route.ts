import { NextResponse } from "next/server"
import { db } from "@/lib/db"

export async function GET() {
  const players = await db.player.findMany({
    orderBy: {
      createdAt: "desc",
    },
  })
  return NextResponse.json(players)
}

export async function POST(req: Request) {
  const { name } = (await req.json()) as { name?: string }
  const trimmedName = name?.trim()

  if (!trimmedName) {
    return NextResponse.json(
      { error: "Player name is required." },
      { status: 400 }
    )
  }

  const player = await db.player.create({
    data: { name: trimmedName },
  })

  return NextResponse.json(player)
}
