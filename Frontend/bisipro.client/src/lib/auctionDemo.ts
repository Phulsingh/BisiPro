/**
 * Sample data and rules for the Live Auction page.
 *
 * There is no auction API yet, so everything here runs in the browser and is
 * lost on refresh. When the API is ready, replace the sample data and let the
 * server decide the calls and the winner.
 */

/** Each of the three calls lasts this long. A new boli starts again from call 1. */
export const CALL_SECONDS = 10
export const CALL_COUNT = 3
/** A new boli must beat the highest one by at least this much. */
export const MINIMUM_RAISE = 500

const CALL_MS = CALL_SECONDS * 1000

export type AuctionMember = {
  id: string
  name: string
  /** Set when this member already took the pot in an earlier cycle. */
  wonInCycle?: number
}

export type Boli = {
  id: number
  memberId: string
  amount: number
  /** How much it beat the previous boli by. */
  raise: number
  /** Auction time when the boli was placed. */
  placedAtMs: number
}

export type AuctionPhase = "ready" | "live" | "paused" | "sold"

export type AuctionState = {
  phase: AuctionPhase
  /** Newest first, so the first one is always the highest. */
  bolis: Boli[]
  clockMs: number
  sinceLastBoliMs: number
  demoStep: number
}

export type AuctionAction =
  | { type: "start" }
  | { type: "pause" }
  | { type: "resume" }
  | { type: "tick"; ms: number }
  | { type: "boli"; memberId: string; amount: number }

export const auctionGroup = {
  name: "Shree Ganesh Bisi",
  cycle: 4,
  totalCycles: 12,
  monthlyAmount: 10000,
}

export const auctionMembers: AuctionMember[] = [
  { id: "m1", name: "Asha Patil" },
  { id: "m2", name: "Ravi Kumar" },
  { id: "m3", name: "Meena Joshi" },
  { id: "m4", name: "Kiran Shetty" },
  { id: "m5", name: "Sunita Rao" },
  { id: "m6", name: "Imran Shaikh" },
  { id: "m7", name: "Pooja Nair" },
  { id: "m8", name: "Vijay Desai" },
  { id: "m9", name: "Lata Kulkarni" },
  { id: "m10", name: "Suresh Gowda", wonInCycle: 1 },
  { id: "m11", name: "Farah Khan", wonInCycle: 2 },
  { id: "m12", name: "Dinesh More", wonInCycle: 3 },
]

/** On the user page, the signed-in user takes the place of this sample member. */
export const MY_MEMBER_ID = "m7"

/** Members who have not taken the pot yet. Only they can place a boli. */
export const eligibleMembers = auctionMembers.filter((member) => !member.wonInCycle)

export const potAmount = auctionGroup.monthlyAmount * auctionMembers.length

/** Bolis the sample members place by themselves, so the page looks live. */
const demoBolis = [
  { afterSeconds: 2, memberId: "m1", raise: 5000 },
  { afterSeconds: 4, memberId: "m2", raise: 1000 },
  { afterSeconds: 3, memberId: "m3", raise: 1500 },
  { afterSeconds: 6, memberId: "m4", raise: 1000 },
  { afterSeconds: 13, memberId: "m2", raise: 2000 },
  { afterSeconds: 4, memberId: "m5", raise: 1500 },
]

export const initialAuctionState: AuctionState = {
  phase: "ready",
  bolis: [],
  clockMs: 0,
  sinceLastBoliMs: 0,
  demoStep: 0,
}

export const getMemberName = (memberId: string) =>
  auctionMembers.find((member) => member.id === memberId)?.name ?? "Member"

export const getMinimumBoli = (state: AuctionState) => (state.bolis[0]?.amount ?? 0) + MINIMUM_RAISE

/** The winner gives up the boli amount, and it is shared equally by every member. */
export const getPayout = (boliAmount: number) => ({
  winnerReceives: potAmount - boliAmount,
  memberSaves: Math.floor(boliAmount / auctionMembers.length),
})

/** Which call is running (1 to 3) and how far it is, or null before the first boli. */
export function getCall(state: AuctionState) {
  if (state.bolis.length === 0) return null

  const elapsedMs = Math.min(state.sinceLastBoliMs, CALL_MS * CALL_COUNT - 1)
  const elapsedInCallMs = elapsedMs % CALL_MS

  return {
    number: Math.floor(elapsedMs / CALL_MS) + 1,
    progress: elapsedInCallMs / CALL_MS,
    secondsLeft: Math.ceil((CALL_MS - elapsedInCallMs) / 1000),
  }
}

/** Explains why a boli cannot be placed, or returns null when it is fine. */
export function getBoliError(state: AuctionState, memberId: string, amount: number): string | null {
  if (state.phase !== "live") return "The auction is not running."
  if (!eligibleMembers.some((member) => member.id === memberId)) return "Choose a member."
  if (state.bolis[0]?.memberId === memberId) return `${getMemberName(memberId)} already has the highest boli.`

  const minimum = getMinimumBoli(state)
  if (!Number.isInteger(amount) || amount < minimum) return `Enter ₹${minimum.toLocaleString("en-IN")} or more.`
  if (amount >= potAmount) return `The boli must be less than the pot of ₹${potAmount.toLocaleString("en-IN")}.`

  return null
}

function placeBoli(state: AuctionState, memberId: string, amount: number): AuctionState {
  if (getBoliError(state, memberId, amount)) return state

  const boli: Boli = {
    id: state.bolis.length + 1,
    memberId,
    amount,
    raise: amount - (state.bolis[0]?.amount ?? 0),
    placedAtMs: state.clockMs,
  }

  return { ...state, bolis: [boli, ...state.bolis], sinceLastBoliMs: 0 }
}

function tick(state: AuctionState, ms: number): AuctionState {
  if (state.phase !== "live") return state

  const next: AuctionState = {
    ...state,
    clockMs: state.clockMs + ms,
    sinceLastBoliMs: state.sinceLastBoliMs + ms,
  }

  const demoBoli = demoBolis[state.demoStep]
  if (demoBoli && next.sinceLastBoliMs >= demoBoli.afterSeconds * 1000) {
    const amount = (state.bolis[0]?.amount ?? 0) + demoBoli.raise
    return placeBoli({ ...next, demoStep: state.demoStep + 1 }, demoBoli.memberId, amount)
  }

  // Nobody beat the last boli during all three calls, so that member wins.
  if (next.bolis.length > 0 && next.sinceLastBoliMs >= CALL_MS * CALL_COUNT) {
    return { ...next, phase: "sold" }
  }

  return next
}

export function auctionReducer(state: AuctionState, action: AuctionAction): AuctionState {
  switch (action.type) {
    case "start":
      return { ...initialAuctionState, phase: "live" }
    case "pause":
      return state.phase === "live" ? { ...state, phase: "paused" } : state
    case "resume":
      return state.phase === "paused" ? { ...state, phase: "live" } : state
    case "tick":
      return tick(state, action.ms)
    case "boli":
      return placeBoli(state, action.memberId, action.amount)
  }
}
