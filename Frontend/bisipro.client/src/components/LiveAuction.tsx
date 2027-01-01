import { type ReactNode, useEffect, useState } from "react"
import { Link } from "react-router-dom"
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  Gavel,
  HandCoins,
  IndianRupee,
  PiggyBank,
  RefreshCw,
  Trophy,
  Wallet,
  WifiOff,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { AuctionStatus } from "@/enums/enum"
import { getCall, getClocks, type LiveAuction } from "@/lib/auction"
import { cn, formatCurrency, formatDateAndTime, getInitials } from "@/lib/utils"
import type { AuctionState, Boli } from "@/services/auctionService"

/** Parts of the live auction shared by the admin page and the user page. */

const TICK_MS = 100
const QUICK_RAISES = [500, 1000, 2000]
const CALL_NAMES = ["First call", "Second call", "Final call"]

const PHASE_LABELS: Record<AuctionStatus, string> = {
  [AuctionStatus.Scheduled]: "Not started",
  [AuctionStatus.Live]: "Live now",
  [AuctionStatus.Paused]: "Paused",
  [AuctionStatus.Sold]: "Finished",
  [AuctionStatus.Cancelled]: "Cancelled",
}

const formatClock = (ms: number) => {
  const seconds = Math.floor(ms / 1000)
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`
}

/** On the user page the signed-in member is shown as "You". The Admin has no member id. */
const getDisplayName = (boli: Boli, myMemberId: string | null) =>
  boli.memberId === myMemberId ? "You" : boli.memberName

/** The current time, updated often enough for a smooth countdown while it runs. */
function useNow(isRunning: boolean) {
  const [now, setNow] = useState(() => performance.now())

  useEffect(() => {
    if (!isRunning) return

    const timer = window.setInterval(() => setNow(performance.now()), TICK_MS)
    return () => window.clearInterval(timer)
  }, [isRunning])

  return now
}

/** The page title, with the page's own buttons on the right. */
export function AuctionHeader({ auction, isReconnecting, children }: { auction: AuctionState; isReconnecting: boolean; children?: ReactNode }) {
  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <Link to="/auctions" className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal hover:text-teal-strong">
            <ArrowLeft className="size-4" /> All auctions
          </Link>
          <h1 className="mt-2 text-page-title font-bold tracking-tight break-words text-brand-ink">{auction.groupName}</h1>
          <p className="mt-1 text-sm text-ink-muted">
            Cycle {auction.cycle} of {auction.totalCycles}{auction.auctionDate && `, ${formatDateAndTime(auction.auctionDate, auction.chittiTime)}`}. The highest boli after 1, 2, 3 wins.
          </p>
        </div>
        {children && <div className="flex flex-wrap gap-2">{children}</div>}
      </div>

      {isReconnecting && (
        <p role="status" className="flex items-center gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3 text-sm font-medium text-amber-700">
          <WifiOff className="size-4 shrink-0" />
          The connection was lost. Connecting again, so the amounts below may be old.
        </p>
      )}
    </div>
  )
}

/** Shown until the auction has loaded, or when it could not be loaded. */
export function AuctionPlaceholder({ error, onRetry }: { error: string | null; onRetry: () => void }) {
  if (error) {
    return (
      <div role="alert" className="flex flex-col items-center rounded-xl border border-red-200 bg-red-50/50 p-8 text-center text-red-800">
        <AlertTriangle className="mb-3 size-9" />
        <h1 className="text-lg font-bold">Unable to open this auction</h1>
        <p className="mt-1 text-sm">{error}</p>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          <Button variant="outline" onClick={onRetry} className="h-9 rounded-xl px-4"><RefreshCw className="size-4" />Try again</Button>
          <Link to="/auctions" className="inline-flex h-9 items-center rounded-xl px-4 text-sm font-semibold hover:underline">All auctions</Link>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6" role="status" aria-label="Loading the auction">
      <Skeleton className="h-16 w-72 max-w-full rounded-xl" />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <Skeleton className="h-[30rem] rounded-2xl" />
        <Skeleton className="h-[30rem] rounded-xl" />
      </div>
    </div>
  )
}

/** The dark panel with the highest boli and the 1, 2, 3 calls. It looks the same in both themes. */
export function AuctionStage({ auction, idleTitle, idleText, idleAction }: {
  auction: LiveAuction
  /** Shown while no auction is running: before the start and after a cancel. */
  idleTitle: string
  idleText: string
  idleAction?: ReactNode
}) {
  const now = useNow(auction.status === AuctionStatus.Live)
  const { clockMs, sinceLastBoliMs } = getClocks(auction, now)

  const highest = auction.bolis[0]
  const call = getCall(auction, sinceLastBoliMs)
  const isIdle = auction.status === AuctionStatus.Scheduled || auction.status === AuctionStatus.Cancelled
  const isSold = auction.status === AuctionStatus.Sold
  const highestName = highest ? getDisplayName(highest, auction.myMemberId) : ""

  return (
    <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0b3a32] via-[#0d5548] to-[#078a76] p-6 text-white shadow-sm sm:p-8">
      <div className="pointer-events-none absolute -top-24 -right-20 size-72 rounded-full bg-white/10 blur-3xl" />

      <div className="relative flex items-center justify-between gap-3">
        <PhaseLabel status={auction.status} />
        <span className="text-sm text-white/75 tabular-nums">Time {formatClock(clockMs)}</span>
      </div>

      {/* A fixed height stops the page jumping when the auction starts or ends. */}
      <div className="relative flex min-h-64 flex-col items-center justify-center py-6 text-center">
        {isIdle ? (
          <>
            <Gavel className="size-10 text-[#d9f0c9]" />
            <p className="mt-4 text-2xl font-bold">{idleTitle}</p>
            <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-white/75">
              {idleText}
            </p>
            {idleAction}
          </>
        ) : !highest ? (
          <>
            <p className="text-2xl font-bold">Waiting for the first boli</p>
            <p className="mt-1.5 text-sm text-white/75">The count starts after someone places a boli.</p>
          </>
        ) : (
          <div key={isSold ? "sold" : highest.id} className="flex flex-col items-center motion-safe:animate-in motion-safe:fade-in motion-safe:zoom-in-95 motion-safe:duration-300">
            {isSold && <Trophy className="mb-3 size-10 text-amber-300" />}
            <p className="text-sm font-medium text-white/75">{isSold ? "Winning boli" : "Highest boli"}</p>
            <p className="mt-1 text-5xl font-bold tracking-tight tabular-nums sm:text-7xl">{formatCurrency(highest.amount)}</p>
            <p className="mt-3 text-xl font-semibold text-[#d9f0c9]">
              {highestName}{isSold && " won the auction"}
            </p>
          </div>
        )}
      </div>

      <ol className="relative grid grid-cols-3 gap-2 border-t border-white/15 pt-6" aria-label="Calls">
        {CALL_NAMES.map((name, index) => {
          const number = index + 1
          const isActive = !isIdle && !isSold && call?.number === number
          const isDone = isSold || (!isIdle && call !== null && number < call.number)

          return (
            <CallStep
              key={name}
              number={number}
              name={name}
              status={isDone ? "done" : isActive ? "active" : "waiting"}
              progress={isDone ? 1 : isActive ? call.progress : 0}
              secondsLeft={isActive ? call.secondsLeft : auction.callSeconds}
            />
          )
        })}
      </ol>

      <p className="sr-only" role="status">
        {highest && !isIdle && (isSold
          ? `${highestName} won with ${formatCurrency(highest.amount)}`
          : `${highestName}, ${formatCurrency(highest.amount)}. ${CALL_NAMES[(call?.number ?? 1) - 1]}`)}
      </p>
    </section>
  )
}

function PhaseLabel({ status }: { status: AuctionStatus }) {
  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-bold">
      <span className={cn("size-2 rounded-full", status === AuctionStatus.Live ? "bg-red-400 motion-safe:animate-pulse" : "bg-white/50")} />
      {PHASE_LABELS[status]}
    </span>
  )
}

const RING_RADIUS = 34
const RING_LENGTH = 2 * Math.PI * RING_RADIUS

/** One of the three calls: a number inside a ring that fills up while the call runs. */
function CallStep({ number, name, status, progress, secondsLeft }: {
  number: number
  name: string
  status: "waiting" | "active" | "done"
  progress: number
  secondsLeft: number
}) {
  const isFinalCall = number === CALL_NAMES.length

  return (
    <li className={cn("flex flex-col items-center text-center", status === "waiting" && "opacity-60")} aria-current={status === "active" ? "step" : undefined}>
      <span className={cn("relative flex size-20 items-center justify-center sm:size-24", status === "active" && (isFinalCall ? "text-amber-300" : "text-[#7ff0d6]"))}>
        <svg viewBox="0 0 76 76" className="absolute inset-0 size-full -rotate-90" aria-hidden="true">
          <circle cx="38" cy="38" r={RING_RADIUS} fill={status === "done" ? "rgb(255 255 255 / 0.12)" : "none"} stroke="rgb(255 255 255 / 0.2)" strokeWidth="5" />
          <circle cx="38" cy="38" r={RING_RADIUS} fill="none" stroke={status === "done" ? "#d9f0c9" : "currentColor"} strokeWidth="5" strokeLinecap="round" strokeDasharray={RING_LENGTH} strokeDashoffset={RING_LENGTH * (1 - progress)} className={progress === 0 ? "opacity-0" : undefined} />
        </svg>
        <span className="text-3xl font-bold tabular-nums sm:text-4xl">{number}</span>
      </span>
      <span className="mt-2.5 text-sm font-semibold">{name}</span>
      <span className="mt-0.5 flex h-5 items-center gap-1 text-xs text-white/75 tabular-nums">
        {status === "done" ? <><Check className="size-3.5" /> Done</> : `${secondsLeft} sec`}
      </span>
    </li>
  )
}

export function BoliHistory({ auction }: { auction: AuctionState }) {
  const { bolis, status, myMemberId } = auction

  return (
    <section className="flex flex-col rounded-xl border border-brand bg-surface shadow-sm">
      <div className="flex items-center justify-between gap-3 border-b border-border-soft p-5">
        <h2 className="text-base font-bold text-brand-ink">All bolis</h2>
        <span className="rounded-full border border-leaf/40 bg-tint/60 px-2.5 py-0.5 text-xs font-bold text-teal-strong tabular-nums">{bolis.length}</span>
      </div>

      {bolis.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center px-6 py-12 text-center">
          <Gavel className="size-8 text-ink-faint" />
          <p className="mt-3 text-sm font-semibold text-brand-ink">No bolis yet</p>
          <p className="mt-1 text-xs text-ink-muted">New bolis will show here, highest first.</p>
        </div>
      ) : (
        <ol className="max-h-[38rem] space-y-1.5 overflow-y-auto p-3">
          {bolis.map((boli, index) => (
            <li
              key={boli.id}
              className={cn(
                "flex items-center gap-3 rounded-xl border p-3 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-top-2",
                index === 0 ? "border-leaf bg-tint/70" : "border-transparent"
              )}
            >
              <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-full text-xs font-bold", index === 0 ? "bg-primary text-white" : "bg-muted text-ink-muted")}>
                {boli.memberId === myMemberId ? "You" : getInitials(boli.memberName)}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold text-ink">{getDisplayName(boli, myMemberId)}</span>
                <span className="block text-xs text-ink-muted tabular-nums">
                  {index === 0 ? (status === AuctionStatus.Sold ? "Winner" : "Highest") : `At ${formatClock(boli.placedAtMs)}`}
                </span>
              </span>
              <span className="shrink-0 text-right tabular-nums">
                <span className="block text-sm font-bold text-ink">{formatCurrency(boli.amount)}</span>
                <span className="block text-xs text-ink-muted">+{formatCurrency(boli.raise)}</span>
              </span>
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}

/** The amount box. It only accepts digits. */
export function BoliAmountInput({ auction, value, onChange, error }: {
  auction: AuctionState
  value: string
  onChange: (value: string) => void
  error: string | null
}) {
  return (
    <div>
      <label htmlFor="boli-amount" className="text-sm font-semibold text-ink-soft">Boli amount</label>
      <div className="relative mt-1.5">
        <IndianRupee className="pointer-events-none absolute top-3.5 left-3 size-4 text-ink-subtle" />
        <Input
          id="boli-amount"
          type="text"
          inputMode="numeric"
          autoComplete="off"
          placeholder={String(auction.minimumBoli)}
          value={value}
          onChange={(event) => onChange(event.target.value.replace(/\D/g, "").slice(0, 9))}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? "boli-error" : undefined}
          className="h-11 rounded-xl border-border bg-field pl-9 text-base font-semibold text-ink tabular-nums placeholder:font-normal placeholder:text-ink-faint"
        />
      </div>
    </div>
  )
}

/** Buttons that fill in the highest boli plus a fixed amount. */
export function QuickRaises({ auction, onPick }: { auction: AuctionState; onPick: (amount: string) => void }) {
  const currentAmount = auction.bolis[0]?.amount ?? 0

  return (
    <div className="flex flex-wrap items-center gap-2">
      {QUICK_RAISES.map((raise) => (
        <button
          key={raise}
          type="button"
          onClick={() => onPick(String(currentAmount + raise))}
          className="h-9 rounded-lg border border-leaf/60 bg-tint/60 px-3 text-sm font-semibold text-teal-strong transition-colors hover:bg-tint focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          +{formatCurrency(raise)}
        </button>
      ))}
    </div>
  )
}

export function AuctionAmounts({ auction }: { auction: AuctionState }) {
  return (
    <div className="grid gap-4 sm:grid-cols-3">
      <AmountCard icon={Wallet} label="Pot this month" value={auction.potAmount} caption={`${auction.memberCount} members × ${formatCurrency(auction.monthlyAmount)}`} />
      <AmountCard icon={HandCoins} label="Winner receives" value={auction.winnerReceives} caption="Pot minus the highest boli" />
      <AmountCard icon={PiggyBank} label="Each member saves" value={auction.memberSaves} caption="The boli, shared equally by everyone" />
    </div>
  )
}

function AmountCard({ icon: Icon, label, value, caption }: { icon: React.ElementType; label: string; value: number | null; caption: string }) {
  return (
    <div className="rounded-xl border border-brand bg-surface p-5 shadow-sm">
      <div className="flex items-center gap-2 text-ink-muted">
        <Icon className="size-4 text-teal" />
        <p className="text-sm font-medium">{label}</p>
      </div>
      <p className="mt-2 text-2xl font-bold tracking-tight text-brand-ink tabular-nums">{value === null ? "-" : formatCurrency(value)}</p>
      <p className="mt-1 text-xs text-ink-muted">{caption}</p>
    </div>
  )
}
