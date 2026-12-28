import { useEffect, useReducer } from "react"

import { auctionReducer, initialAuctionState } from "@/lib/auctionDemo"

const TICK_MS = 100

/** Runs the sample auction in this browser tab. Replace it with live server updates later. */
export function useAuctionDemo() {
  const [auction, dispatch] = useReducer(auctionReducer, initialAuctionState)
  const isLive = auction.phase === "live"

  // Real elapsed time is used, so the calls stay correct even when the browser slows the timer.
  useEffect(() => {
    if (!isLive) return

    let last = performance.now()
    const timer = window.setInterval(() => {
      const now = performance.now()
      dispatch({ type: "tick", ms: now - last })
      last = now
    }, TICK_MS)

    return () => window.clearInterval(timer)
  }, [isLive])

  return [auction, dispatch] as const
}
