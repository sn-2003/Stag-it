import { redirect } from "next/navigation"

export default async function AuthCallbackPage({
  searchParams,
}: {
  searchParams: { code?: string }
}) {
  // Redirect to dashboard after successful authentication
  redirect("/dashboard")
}
