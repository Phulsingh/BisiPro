import type { ApiResponse } from "@/config/apiService"
import { AuctionStatus } from "@/enums/enum"
import { getApiErrorMessage } from "@/lib/apiError"
import { formatCurrency } from "@/lib/utils"
import type { AuctionState } from "@/services/auctionService"

/** The auction as shown on the page, with the moment it arrived in this browser. */
export type LiveAuction = AuctionState & {
  /** From performance.now(). The clocks run on from here until the next update. */
  receivedAt: number
}

/** How long the auction and the current count have been running at this moment. */
export function getClocks(auction: LiveAuction, now: number) {
  const passed = auction.status === AuctionStatus.Live ? Math.max(0, now - auction.receivedAt) : 0

  return {
    clockMs: auction.clockMs + passed,
    // The count only runs after the first boli.
    sinceLastBoliMs: auction.bolis.length > 0 ? auction.sinceLastBoliMs + passed : 0,
  }
}

/** Which call is running (1 to 3) and how far it is, or null before the first boli. */
export function getCall(auction: LiveAuction, sinceLastBoliMs: number) {
  if (auction.bolis.length === 0) return null

  const callMs = auction.callSeconds * 1000
  // Only the server ends the auction, so the last call stays until it says so.
  const elapsedMs = Math.min(sinceLastBoliMs, callMs * auction.callCount - 1)
  const elapsedInCallMs = elapsedMs % callMs

  return {
    number: Math.floor(elapsedMs / callMs) + 1,
    progress: elapsedInCallMs / callMs,
    secondsLeft: Math.ceil((callMs - elapsedInCallMs) / 1000),
  }
}

/**
 * Explains why a boli cannot be placed, or returns null when it looks fine. This
 * only saves a round trip: the server checks every boli again and decides.
 */
export function getBoliError(auction: AuctionState, memberId: string | null, amount: number): string | null {
  if (auction.status !== AuctionStatus.Live) return "The auction is not running."

  const member = auction.members.find((item) => item.memberId === memberId)
  if (!member) return "Choose a member."
  if (member.wonInCycle !== null) return `${member.name} already won in cycle ${member.wonInCycle}.`
  if (auction.bolis[0]?.memberId === memberId) return `${member.name} already has the highest boli.`

  if (!Number.isInteger(amount) || amount < auction.minimumBoli) return `Enter ${formatCurrency(auction.minimumBoli)} or more.`
  if (amount >= auction.potAmount) return `The boli must be less than the pot of ${formatCurrency(auction.potAmount)}.`

  return null
}

/** Runs one auction request. Returns the message to show, or null when it worked. */
export async function runAuctionRequest(request: () => Promise<ApiResponse<boolean>>, fallback: string): Promise<string | null> {
  try {
    const response = await request()
    return response.isSuccess ? null : response.error || fallback
  } catch (error) {
    return getApiErrorMessage(error, fallback)
  }
}
