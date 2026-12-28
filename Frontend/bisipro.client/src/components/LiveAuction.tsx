import {
  Check,
  Gavel,
  HandCoins,
  IndianRupee,
  PiggyBank,
  Play,
  Trophy,
  Wallet,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  auctionGroup,
  auctionMembers,
  type AuctionPhase,
  type AuctionState,
  type Boli,
  CALL_COUNT,
  CALL_SECONDS,
  getCall,
  getMemberName,
  getMinimumBoli,
  getPayout,
  potAmount,
} from "@/lib/auctionDemo"
import { cn, formatCurrency, getInitials } from "@/lib/utils"

/** Parts of the live auction shared by the admin page and the user page. */

const QUICK_RAISES = [500, 1000, 2000]
const CALL_NAMES = ["First call", "Second call", "Final call"]

const formatClock = (ms: number) => {
  const seconds = Math.floor(ms / 1000)
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`
}

const getDisplayName = (memberId: string, myMemberId?: string) =>
  memberId === myMemberId ? "You" : getMemberName(memberId)

/** The dark panel with the highest boli and the 1, 2, 3 calls. It looks the same in both themes. */
export function AuctionStage({ auction, myMemberId, readyTitle, readyText, startLabel, onStart }: {
  auction: AuctionState
  /** On the user page this member is shown as "You". */
  myMemberId?: string
  readyTitle: string
  readyText: string
  startLabel: string
  onStart: () => void
}) {
  const highest = auction.bolis[0]
  const call = getCall(auction)
  const isSold = auction.phase === "sold"
  const highestName = highest ? getDisplayName(highest.memberId, myMemberId) : ""

  return (
    <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0b3a32] via-[#0d5548] to-[#078a76] p-6 text-white shadow-sm sm:p-8">
      <div className="pointer-events-none absolute -top-24 -right-20 size-72 rounded-full bg-white/10 blur-3xl" />

      <div className="relative flex items-center justify-between gap-3">
        <PhaseLabel phase={auction.phase} />
        <span className="text-sm text-white/75 tabular-nums">Time {formatClock(auction.clockMs)}</span>
      </div>

      {/* A fixed height stops the page jumping when the auction starts or ends. */}
      <div className="relative flex min-h-64 flex-col items-center justify-center py-6 text-center">
        {auction.phase === "ready" ? (
          <>
            <Gavel className="size-10 text-[#d9f0c9]" />
            <p className="mt-4 text-2xl font-bold">{readyTitle}</p>
            <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-white/75">
              {readyText}
            </p>
            <Button onClick={onStart} className="mt-5 h-11 gap-2 rounded-xl bg-white px-6 font-bold text-[#0b3a32] hover:bg-[#d9f0c9]">
              <Play className="size-4" /> {startLabel}
            </Button>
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
          const isActive = !isSold && call?.number === number
          const isDone = isSold || (call !== null && number < call.number)

          return (
            <CallStep
              key={name}
              number={number}
              name={name}
              status={isDone ? "done" : isActive ? "active" : "waiting"}
              progress={isDone ? 1 : isActive ? call.progress : 0}
              secondsLeft={isActive ? call.secondsLeft : CALL_SECONDS}
            />
          )
        })}
      </ol>

      <p className="sr-only" role="status">
        {highest && (isSold
          ? `${highestName} won with ${formatCurrency(highest.amount)}`
          : `${highestName}, ${formatCurrency(highest.amount)}. ${CALL_NAMES[(call?.number ?? 1) - 1]}`)}
      </p>
    </section>
  )
}

function PhaseLabel({ phase }: { phase: AuctionPhase }) {
  const label = { ready: "Not started", live: "Live now", paused: "Paused", sold: "Finished" }[phase]

  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-bold">
      <span className={cn("size-2 rounded-full", phase === "live" ? "bg-red-400 motion-safe:animate-pulse" : "bg-white/50")} />
      {label}
    </span>
  )
}

const RING_RADIUS = 34
const RING_LENGTH = 2 * Math.PI * RING_RADIUS

/** One of the three calls: a number inside a ring that fills up in 10 seconds. */
function CallStep({ number, name, status, progress, secondsLeft }: {
  number: number
  name: string
  status: "waiting" | "active" | "done"
  progress: number
  secondsLeft: number
}) {
  const isFinalCall = number === CALL_COUNT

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

export function BoliHistory({ bolis, phase, myMemberId }: { bolis: Boli[]; phase: AuctionPhase; myMemberId?: string }) {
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
                {boli.memberId === myMemberId ? "You" : getInitials(getMemberName(boli.memberId))}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold text-ink">{getDisplayName(boli.memberId, myMemberId)}</span>
                <span className="block text-xs text-ink-muted tabular-nums">
                  {index === 0 ? (phase === "sold" ? "Winner" : "Highest") : `At ${formatClock(boli.placedAtMs)}`}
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
          placeholder={String(getMinimumBoli(auction))}
          value={value}
          onChange={(event) => onChange(event.target.value.replace(/\D/g, "").slice(0, 7))}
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
  const highest = auction.bolis[0]
  const payout = highest ? getPayout(highest.amount) : null

  return (
    <div className="grid gap-4 sm:grid-cols-3">
      <AmountCard icon={Wallet} label="Pot this month" value={potAmount} caption={`${auctionMembers.length} members × ${formatCurrency(auctionGroup.monthlyAmount)}`} />
      <AmountCard icon={HandCoins} label="Winner receives" value={payout?.winnerReceives} caption="Pot minus the highest boli" />
      <AmountCard icon={PiggyBank} label="Each member saves" value={payout?.memberSaves} caption="The boli, shared equally by everyone" />
    </div>
  )
}

function AmountCard({ icon: Icon, label, value, caption }: { icon: React.ElementType; label: string; value?: number; caption: string }) {
  return (
    <div className="rounded-xl border border-brand bg-surface p-5 shadow-sm">
      <div className="flex items-center gap-2 text-ink-muted">
        <Icon className="size-4 text-teal" />
        <p className="text-sm font-medium">{label}</p>
      </div>
      <p className="mt-2 text-2xl font-bold tracking-tight text-brand-ink tabular-nums">{value === undefined ? "-" : formatCurrency(value)}</p>
      <p className="mt-1 text-xs text-ink-muted">{caption}</p>
    </div>
  )
}
