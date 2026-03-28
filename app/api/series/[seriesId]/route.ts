import { NextResponse } from "next/server"
import { loadCompletedMatches } from "@/lib/storage"

export async function GET(
  req: Request,
  { params }: { params: Promise<{ seriesId: string }> }
) {
  const { seriesId } = await params

  const completedMatches = loadCompletedMatches()
  const seriesMatches = completedMatches.filter((m) => m.seriesId === seriesId)

  return NextResponse.json(seriesMatches)
}
