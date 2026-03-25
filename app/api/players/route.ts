import { NextResponse } from "next/server"
import { db } from "@/lib/db"

export async function GET() {
  const players = await db.player.findMany()
  return NextResponse.json(players)
}

export async function POST(req: Request) {
  const { name } = await req.json()

  const player = await db.player.create({
    data: { name }
  })

  return NextResponse.json(player)
}