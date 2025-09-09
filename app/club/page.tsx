import { redirect } from "next/navigation"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { ClubDashboard } from "@/components/club/club-dashboard"

export default async function ClubPage() {
  const session = await getServerSession(authOptions)

  if (!session?.user) {
    redirect("/auth/login")
  }

  // Check if user has a club profile
  const club = await prisma.club.findFirst({
    where: { ownerId: session.user.id },
    select: {
      id: true,
      name: true,
      description: true,
      location: true,
      address: true,
      phone: true,
      email: true,
      websiteUrl: true,
      capacity: true,
      verificationStatus: true,
      licenseNumber: true,
      logoUrl: true,
      coverImageUrl: true,
      isVerified: true
    }
  })

  if (!club) {
    redirect("/club/register")
  }

  // Ensure all required fields are present and properly typed
  const safeClub = {
    ...club,
    description: club.description || '', // Ensure description is always a string
    phone: club.phone || '',
    email: club.email || '',
    address: club.address || '',
    location: club.location || '',
    licenseNumber: club.licenseNumber || '',
    capacity: club.capacity || 0,
    verificationStatus: club.verificationStatus || 'PENDING',
    isVerified: club.isVerified || false,
    websiteUrl: club.websiteUrl || undefined, // Ensure websiteUrl is either string or undefined
    logoUrl: club.logoUrl || undefined, // Ensure logoUrl is either string or undefined
    coverImageUrl: club.coverImageUrl || undefined // Ensure coverImageUrl is either string or undefined
  }

  return <ClubDashboard club={safeClub} />
}
