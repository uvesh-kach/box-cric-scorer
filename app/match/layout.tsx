import { LiveMatchOverlay } from "@/components/LiveMatchOverlay"

export default function MatchLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <>
      {children}
      <LiveMatchOverlay />
    </>
  )
}
