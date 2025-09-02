import { redirect } from "next/navigation"
import { SignOutButton } from "@/components/sign-out-button"
import { createClient } from "@/lib/supabase/server"

export default async function ProtectedPage() {
  const supabase = await createClient()

  const { data, error } = await supabase.auth.getUser()
  if (error || !data?.user) {
    redirect("/auth/login")
  }

  return (
    <div className="flex-1 w-full flex flex-col gap-6 p-6">
      <h1 className="text-xl font-semibold">Protected Page</h1>
      <p className="text-sm text-muted-foreground">
        Signed in as: <span className="font-medium">{data.user.email}</span>
      </p>
      <div>
        <SignOutButton />
      </div>
    </div>
  )
}
