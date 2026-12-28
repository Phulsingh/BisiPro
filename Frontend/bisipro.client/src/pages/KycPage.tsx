import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from "react"
import { AlertTriangle, CheckCircle2, Clock3, ImageUp, RefreshCw, ShieldCheck } from "lucide-react"

import { KycImage } from "@/components/KycImage"
import { KycStatusBadge } from "@/components/KycStatusBadge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { KycStatus } from "@/enums/enum"
import { getApiErrorMessage } from "@/lib/apiError"
import { formatDate } from "@/lib/utils"
import { kycService, type MyKyc } from "@/services/kycService"

const ACCEPTED_TYPES = ["image/jpeg", "image/png"]
const MAX_SIZE_IN_BYTES = 5 * 1024 * 1024

/** The user's own KYC page: upload one image and follow its review. */
const KycPage = () => {
  const [kyc, setKyc] = useState<MyKyc | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [file, setFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState<string | null>(null)

  const fetchKyc = useCallback(async () => {
    try {
      setLoading(true)
      setLoadError(null)
      const response = await kycService.getMyKyc()

      if (!response.isSuccess || !response.data) {
        setLoadError(response.error || "We could not load your KYC status.")
        return
      }

      setKyc(response.data)
    } catch (error) {
      setLoadError(getApiErrorMessage(error, "We could not load your KYC status."))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchKyc()
  }, [fetchKyc])

  // Frees the previous preview whenever it is replaced or the page closes.
  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl)
    }
  }, [previewUrl])

  const selectFile = (selected: File | null) => {
    setFile(selected)
    setPreviewUrl(selected ? URL.createObjectURL(selected) : null)
  }

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const selected = event.target.files?.[0]
    // Lets the same file be picked again after an error.
    event.target.value = ""
    if (!selected) return

    setUploadError(null)

    if (!ACCEPTED_TYPES.includes(selected.type)) {
      selectFile(null)
      setUploadError("Only JPG and PNG images are allowed.")
      return
    }
    if (selected.size > MAX_SIZE_IN_BYTES) {
      selectFile(null)
      setUploadError("The image must be 5 MB or smaller.")
      return
    }

    selectFile(selected)
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!file || uploading) return

    try {
      setUploading(true)
      setUploadError(null)
      const response = await kycService.uploadKyc(file)

      if (!response.isSuccess) {
        setUploadError(response.error || "We could not upload your image. Please try again.")
        return
      }

      selectFile(null)
      await fetchKyc()
    } catch (error) {
      setUploadError(getApiErrorMessage(error, "We could not upload your image. Please try again."))
    } finally {
      setUploading(false)
    }
  }

  // Mirrors the API: no new upload while one is being reviewed or approved.
  const canUpload =
    kyc !== null &&
    kyc.kycStatus !== KycStatus.Completed &&
    !(kyc.kycStatus === KycStatus.Pending && kyc.documentId)

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-page-title font-bold tracking-tight text-brand-ink">KYC Verification</h1>
        <p className="mt-1 text-sm text-[#60736c]">Upload one photo of your ID. An admin checks it before you can join a savings group.</p>
      </div>

      {loading ? (
        <div className="space-y-4 rounded-xl border border-brand bg-white p-6 shadow-sm">
          <Skeleton className="h-5 w-40" />
          <Skeleton className="h-56 w-full rounded-xl" />
        </div>
      ) : loadError || !kyc ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-red-200 bg-red-50/50 p-8 text-center text-red-800" role="alert">
          <AlertTriangle className="mb-3 size-10 text-red-600" />
          <h2 className="text-lg font-bold">Failed to load your KYC</h2>
          <p className="mt-1 max-w-md text-sm text-red-700/80">{loadError}</p>
          <Button onClick={fetchKyc} variant="outline" className="mt-4 rounded-xl border-red-200 bg-white text-red-800 hover:bg-red-50"><RefreshCw className="size-4" />Try again</Button>
        </div>
      ) : (
        <section className="rounded-xl border border-brand bg-white shadow-sm">
          <div className="flex items-center justify-between gap-4 border-b border-[#d9e2dc] px-6 py-4">
            <h2 className="flex items-center gap-2 text-base font-bold text-brand-ink"><ShieldCheck className="size-5 text-[#078a76]" />Your status</h2>
            <KycStatusBadge status={kyc.kycStatus} />
          </div>

          <div className="space-y-5 p-6">
            <StatusMessage kyc={kyc} />

            {canUpload ? (
              <form onSubmit={handleSubmit} className="space-y-4">
                <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-[#cedbd3] bg-[#f5f7f3]/40 p-6 text-center transition-colors focus-within:border-[#078a76] focus-within:ring-3 focus-within:ring-[#078a76]/20 hover:border-[#078a76]">
                  {previewUrl ? (
                    <img src={previewUrl} alt="Preview of the image you selected" className="max-h-80 rounded-lg object-contain" />
                  ) : (
                    <ImageUp className="size-8 text-[#078a76]" />
                  )}
                  <span className="mt-3 max-w-full truncate text-sm font-semibold text-[#183630]">{file ? file.name : "Choose an image"}</span>
                  <span className="mt-1 text-xs text-[#788b83]">{file ? "Click to choose a different image" : "JPG or PNG, up to 5 MB"}</span>
                  <input type="file" accept={ACCEPTED_TYPES.join(",")} onChange={handleFileChange} disabled={uploading} className="sr-only" />
                </label>

                {uploadError && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{uploadError}</p>}

                <Button type="submit" disabled={!file || uploading} className="h-11 w-full cursor-pointer rounded-xl bg-[#078a76] font-semibold text-white hover:bg-[#056c5c] disabled:cursor-not-allowed sm:w-auto sm:px-6">
                  {uploading && <RefreshCw className="size-4 animate-spin" />}
                  {uploading ? "Uploading..." : "Submit for review"}
                </Button>
              </form>
            ) : (
              kyc.documentId && <KycImage key={`${kyc.documentId}-${kyc.submittedAt}`} documentId={kyc.documentId} alt="The KYC image you submitted" />
            )}
          </div>
        </section>
      )}
    </div>
  )
}

function StatusMessage({ kyc }: { kyc: MyKyc }) {
  if (kyc.kycStatus === KycStatus.Completed) {
    return <p className="flex items-start gap-2 text-sm text-[#056c5c]"><CheckCircle2 className="mt-0.5 size-4 shrink-0" />Your KYC is approved. You can now be accepted into savings groups.</p>
  }

  if (kyc.kycStatus === KycStatus.Rejected) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50/50 px-4 py-3 text-sm text-red-800">
        <p className="flex items-start gap-2 font-semibold"><AlertTriangle className="mt-0.5 size-4 shrink-0 text-red-600" />Your KYC was rejected. Please upload a new image.</p>
        {kyc.rejectionReason && <p className="mt-1 pl-6 break-words">Reason: {kyc.rejectionReason}</p>}
      </div>
    )
  }

  if (kyc.kycStatus === KycStatus.Pending && kyc.documentId) {
    return <p className="flex items-start gap-2 text-sm text-amber-700"><Clock3 className="mt-0.5 size-4 shrink-0" />Submitted on {formatDate(kyc.submittedAt ?? "")}. An admin will review it soon.</p>
  }

  return <p className="text-sm text-[#60736c]">You have not submitted your KYC yet. Make sure the photo is clear and all the text can be read.</p>
}

export default KycPage
