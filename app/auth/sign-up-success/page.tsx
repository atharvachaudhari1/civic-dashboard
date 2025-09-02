import Link from "next/link"

export default function SignUpSuccessPage() {
  return (
    <main className="flex min-h-svh items-center justify-center p-6">
      <div className="max-w-sm w-full space-y-4 text-center">
        <h1 className="text-2xl font-semibold">Check your inbox</h1>
        <p className="text-sm text-muted-foreground">
          We’ve sent you a confirmation email. After confirming, you can access the app.
        </p>
        <div className="flex items-center justify-center gap-3">
          <Link href="/auth/login" className="underline underline-offset-4">
            Back to Login
          </Link>
          <span aria-hidden="true" className="text-muted-foreground">
            •
          </span>
          <Link href="/protected" className="underline underline-offset-4">
            Go to App
          </Link>
        </div>
      </div>
    </main>
  )
}
