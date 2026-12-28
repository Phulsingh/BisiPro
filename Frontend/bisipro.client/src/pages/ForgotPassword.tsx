import { ArrowLeft, ArrowRight, LockKeyhole, MailCheck, MailQuestion } from "lucide-react"
import { isAxiosError } from "axios"
import { type FormEvent, useState } from "react"
import { Link } from "react-router-dom"

import { AuthShell } from "@/components/auth-shell"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { authService } from "@/services/authService"

const inputClassName =
  "h-12 rounded-xl border-border bg-surface px-4 text-ink shadow-[0_1px_2px_rgba(24,54,48,0.04)] placeholder:text-ink-faint focus-visible:border-teal focus-visible:ring-teal/20"

const ForgotPassword = () => {
  const [email, setEmail] = useState("")
  const [errorMessage, setErrorMessage] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isSent, setIsSent] = useState(false)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setErrorMessage("")

    const trimmedEmail = email.trim()
    if (!trimmedEmail) {
      setErrorMessage("Please enter the email address linked to your account.")
      return
    }

    setIsSubmitting(true)
    try {
      const response = await authService.forgotPassword(trimmedEmail)

      if (!response.isSuccess) {
        setErrorMessage(response.error || "We could not send the reset link. Please try again.")
        return
      }

      setIsSent(true)
    } catch (error) {
      if (isAxiosError<{ error?: string; message?: string }>(error)) {
        setErrorMessage(
          error.response?.data?.error ||
            error.response?.data?.message ||
            "We could not send the reset link. Please try again."
        )
      } else {
        setErrorMessage("We could not send the reset link. Please try again.")
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <AuthShell>
      <section className="relative z-10 w-full max-w-[27rem]" aria-labelledby="forgot-password-heading">
        {isSent ? (
          /* Confirmation State */
          <div>
            <span className="mb-6 flex size-12 items-center justify-center rounded-2xl bg-tint text-teal-strong">
              <MailCheck className="size-6" />
            </span>
            <p className="mb-3 text-xs font-bold tracking-[0.18em] text-teal uppercase">Check your inbox</p>
            <h1
              id="forgot-password-heading"
              className="font-serif text-4xl leading-[1.06] font-semibold tracking-[-0.045em] text-ink sm:text-[2.7rem]"
            >
              Reset link sent.
            </h1>
            <p className="mt-3 max-w-sm text-[0.95rem] leading-6 text-ink-muted">
              If an account exists for <span className="font-semibold text-ink">{email.trim()}</span>, we've sent
              a link to reset your password. The link expires shortly, so use it soon.
            </p>

            <div className="mt-7 rounded-xl border border-border bg-surface p-4 text-sm leading-6 text-ink-muted">
              Didn't get the email? Check your spam folder, or{" "}
              <button
                type="button"
                onClick={() => setIsSent(false)}
                className="cursor-pointer font-bold text-teal underline-offset-4 hover:underline"
              >
                try a different address
              </button>
              .
            </div>

            <Link
              to="/login"
              className="mt-6 flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-border bg-surface text-sm font-semibold text-ink-soft transition-colors hover:border-[#b3c3ba] dark:hover:border-teal/60 hover:bg-field"
            >
              <ArrowLeft className="size-4" />
              Back to sign in
            </Link>
          </div>
        ) : (
          /* Request Form State */
          <div>
            <span className="mb-6 flex size-12 items-center justify-center rounded-2xl bg-tint text-teal-strong">
              <MailQuestion className="size-6" />
            </span>
            <p className="mb-3 text-xs font-bold tracking-[0.18em] text-teal uppercase">Account recovery</p>
            <h1
              id="forgot-password-heading"
              className="font-serif text-4xl leading-[1.06] font-semibold tracking-[-0.045em] text-ink sm:text-[2.7rem]"
            >
              Forgot your password?
            </h1>
            <p className="mt-3 max-w-sm text-[0.95rem] leading-6 text-ink-muted">
              Enter the email address linked to your account and we'll send you a link to set a new password.
            </p>

            <form className="mt-8 space-y-5" onSubmit={handleSubmit} noValidate>
              <div className="space-y-2">
                <label htmlFor="email" className="text-sm font-semibold text-ink-soft">
                  Email address
                </label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  autoFocus
                  placeholder="you@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className={inputClassName}
                />
              </div>

              {errorMessage && (
                <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
                  {errorMessage}
                </p>
              )}

              <Button
                type="submit"
                disabled={isSubmitting}
                className="mt-1 h-12 w-full cursor-pointer rounded-xl bg-primary px-4 text-sm font-bold text-white shadow-[0_8px_18px_rgba(7,138,118,0.18)] hover:bg-primary-hover"
              >
                {isSubmitting ? "Sending link…" : "Send reset link"} <ArrowRight className="size-4" />
              </Button>

              <p className="pt-1 text-center text-sm text-ink-muted">
                Remembered it?{" "}
                <Link to="/login" className="font-bold text-teal underline-offset-4 hover:underline">
                  Back to sign in
                </Link>
              </p>
            </form>
          </div>
        )}

        <p className="mt-8 flex items-center justify-center gap-2 text-xs text-ink-subtle">
          <LockKeyhole className="size-3.5" />
          Your information is securely encrypted.
        </p>
      </section>
    </AuthShell>
  )
}

export default ForgotPassword
