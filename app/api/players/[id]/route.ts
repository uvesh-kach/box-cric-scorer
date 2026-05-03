import { NextResponse } from "next/server"
import { db } from "@/lib/db"

type RouteContext = {
  params: Promise<{
    id: string
  }>
}

export async function PATCH(req: Request, context: RouteContext) {
  const { id } = await context.params
  const { name } = (await req.json()) as { name?: string }
  const trimmedName = name?.trim()

  if (!trimmedName) {
    return NextResponse.json(
      { error: "Player name is required." },
      { status: 400 }
    )
  }

  try {
    const duplicate = await db.player.findFirst({
      where: {
        name: { equals: trimmedName, mode: "insensitive" },
        NOT: { id },
      },
    })

    if (duplicate) {
      return NextResponse.json(
        { error: `A player named "${trimmedName}" already exists.` },
        { status: 409 }
      )
    }

    const player = await db.player.update({
      where: { id },
      data: { name: trimmedName },
    })

    return NextResponse.json(player)
  } catch {
    return NextResponse.json({ error: "Player not found." }, { status: 404 })
  }
}

export async function DELETE(_req: Request, context: RouteContext) {
  const { id } = await context.params

  try {
    await db.player.delete({
      where: { id },
    })

    return new NextResponse(null, { status: 204 })
  } catch {
    return NextResponse.json(
      { error: "Unable to remove player. They may be used in match records." },
      { status: 400 }
    )
  }
}
