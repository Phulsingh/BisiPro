import { useEffect, useState } from "react"
import { isAxiosError } from "axios"

import { getApiErrorMessage } from "@/lib/apiError"
import type { LiveAuction } from "@/lib/auction"
import { auctionService, type AuctionState } from "@/services/auctionService"

const RETRY_MS = 3000
const OPEN_MARGIN_MS = 300
const LOAD_ERROR = "Unable to load this auction. Please try again."

/**
 * Loads the auction of a group and keeps it up to date over SignalR. When the
 * connection drops it connects again and reloads, because updates sent in the
 * meantime are lost.
 */
export function useAuction(groupId: string) {
  const [auction, setAuction] = useState<LiveAuction | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isReconnecting, setIsReconnecting] = useState(false)
  const [retry, setRetry] = useState(0)

  useEffect(() => {
    let disposed = false
    let updateCount = 0
    let retryTimer: number | undefined
    let openTimer: number | undefined
    const connection = auctionService.createConnection()

    const show = (next: AuctionState) => {
      const receivedAt = performance.now()

      setAuction((current) => {
        // Two updates sent at almost the same time can arrive in the wrong order.
        if (current && current.auctionId === next.auctionId && next.version < current.version) return current
        return { ...next, myMemberId: next.myMemberId ?? current?.myMemberId ?? null, receivedAt }
      })

      // Nothing is sent when the chitti time comes, so ask again just after it.
      window.clearTimeout(openTimer)
      if (next.opensInMs != null) openTimer = window.setTimeout(refresh, next.opensInMs + OPEN_MARGIN_MS)
    }

    const load = async () => {
      const updatesBefore = updateCount
      const response = await auctionService.getAuction(groupId)
      if (!response.isSuccess || !response.data) throw new Error(response.error ?? LOAD_ERROR)

      // A live update that came in meanwhile is newer than this answer.
      if (!disposed && updateCount === updatesBefore) show(response.data)
    }

    const connect = async () => {
      try {
        // This also renews an expired token, which SignalR cannot do itself.
        await load()
        if (disposed) return

        await connection.start()
        await connection.invoke("JoinAuction", groupId)
        // Loaded again, for a change made just before joining.
        await load()
        if (disposed) return

        setError(null)
        setIsReconnecting(false)
      } catch (connectError) {
        if (disposed) return

        setError(getApiErrorMessage(connectError, LOAD_ERROR))

        // The server answered and said no, for example when the user is not in
        // this group. Trying again would not help.
        const status = isAxiosError(connectError) ? connectError.response?.status : undefined
        if (status !== undefined && status < 500) {
          setAuction(null)
          void connection.stop()
          return
        }

        await connection.stop()
        connectLater()
      }
    }

    const connectLater = () => {
      if (disposed) return
      setIsReconnecting(true)
      window.clearTimeout(retryTimer)
      retryTimer = window.setTimeout(() => void connect(), RETRY_MS)
    }

    const refresh = () => {
      load().catch(() => {
        // The connection reports its own problems.
      })
    }

    connection.on("AuctionChanged", (next: AuctionState) => {
      updateCount++
      show(next)
    })
    connection.onclose(connectLater)
    // A page left open overnight must notice that the auction day has come.
    window.addEventListener("focus", refresh)
    void connect()

    return () => {
      disposed = true
      window.clearTimeout(retryTimer)
      window.clearTimeout(openTimer)
      window.removeEventListener("focus", refresh)
      void connection.stop()
    }
  }, [groupId, retry])

  const reload = () => {
    setError(null)
    setRetry((current) => current + 1)
  }

  return { auction, error, isReconnecting, reload }
}
