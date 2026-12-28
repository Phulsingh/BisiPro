import { useEffect, useState } from "react"
import { ImageOff } from "lucide-react"

import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"
import { kycService } from "@/services/kycService"

type KycImageProps = {
  documentId: string
  alt: string
  className?: string
  /** Told whether the image is on screen, e.g. to allow approving it. */
  onLoadedChange?: (loaded: boolean) => void
}

/**
 * Shows a private KYC image. Give it a `key` that changes with the document so
 * a newly uploaded image is fetched again.
 */
export function KycImage({ documentId, alt, className, onLoadedChange }: KycImageProps) {
  const [imageUrl, setImageUrl] = useState<string | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    let objectUrl: string | null = null

    const loadImage = async () => {
      try {
        const image = await kycService.getKycImage(documentId, controller.signal)
        if (controller.signal.aborted) return

        objectUrl = URL.createObjectURL(image)
        setImageUrl(objectUrl)
      } catch {
        if (!controller.signal.aborted) setFailed(true)
      }
    }

    loadImage()

    return () => {
      controller.abort()
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [documentId])

  if (failed) {
    return (
      <div className={cn("flex h-56 flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-[#cedbd3] bg-[#f5f7f3]/40 text-sm text-[#60736c]", className)} role="alert">
        <ImageOff className="size-6 text-[#788b83]" />
        The image could not be loaded.
      </div>
    )
  }

  if (!imageUrl) return <Skeleton className={cn("h-56 w-full rounded-xl", className)} />

  return (
    <img
      src={imageUrl}
      alt={alt}
      onLoad={() => onLoadedChange?.(true)}
      onError={() => { setFailed(true); onLoadedChange?.(false) }}
      className={cn("max-h-96 w-full rounded-xl border border-[#cedbd3] bg-[#f5f7f3] object-contain", className)}
    />
  )
}
