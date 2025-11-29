import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { createClient } from "@supabase/supabase-js"
import { getCurrentUser } from "@/lib/auth-helper"

export async function POST(request: NextRequest) {
  try {
    // Authenticate and ensure admin
    const user = await getCurrentUser(request)
    if (!user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const appUser = await prisma.user.findUnique({ where: { id: user.id }, select: { isAdmin: true } })
    if (!appUser || !appUser.isAdmin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

    const data = await request.formData()

    const name = data.get('name') as string | null
    const location = data.get('location') as string | null
    const address = data.get('address') as string | null
    const phone = data.get('phone') as string | null
    const description = data.get('description') as string | null
    const websiteUrl = data.get('websiteUrl') as string | null
    const instagramHandle = data.get('instagramHandle') as string | null
    const capacityStr = data.get('capacity') as string | null
    const licenseNumber = data.get('licenseNumber') as string | null

    if (!name || !location || !address || !phone) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    const capacity = capacityStr ? parseInt(capacityStr) : undefined

    // Create club with admin as owner
    const club = await prisma.club.create({
      data: {
        name,
        description: description || undefined,
        location,
        address,
        mapLink: data.get('mapLink') as string | null || undefined,
        phone,
        websiteUrl: websiteUrl || undefined,
        instagramHandle: instagramHandle || undefined,
        capacity: capacity || undefined,
        licenseNumber: licenseNumber || undefined,
        owner: { connect: { id: user.id } },
        verificationStatus: 'APPROVED',
        isVerified: true
      }
    })

    // Initialize Supabase admin client
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    )

    // Handle logo file
    const logoEntry = data.get('logo') as File | null
    if (logoEntry && (logoEntry as any).size) {
      const file = logoEntry as File
      const fileName = `clubs/${club.id}/logo-${Date.now()}-${file.name}`
      const { error: uploadError } = await supabase.storage.from('club-logos').upload(fileName, file, { upsert: false })
      if (!uploadError) {
        const { data: urlData } = await supabase.storage.from('club-logos').getPublicUrl(fileName)
        const publicUrl = (urlData as any)?.publicUrl || undefined
        if (publicUrl) {
          await prisma.club.update({ where: { id: club.id }, data: { logoUrl: publicUrl } })
        }
      }
    }

    // Handle cover image
    const coverEntry = data.get('cover') as File | null
    if (coverEntry && (coverEntry as any).size) {
      const file = coverEntry as File
      const fileName = `clubs/${club.id}/cover-${Date.now()}-${file.name}`
      const { error: uploadError } = await supabase.storage.from('club-logos').upload(fileName, file, { upsert: false })
      if (!uploadError) {
        const { data: urlData } = await supabase.storage.from('club-logos').getPublicUrl(fileName)
        const publicUrl = (urlData as any)?.publicUrl || undefined
        if (publicUrl) {
          await prisma.club.update({ where: { id: club.id }, data: { coverImageUrl: publicUrl } })
        }
      }
    }

    // Handle gallery files (can be multiple with the same key 'photos')
    const photos: File[] = []
    for (const key of Array.from((data as any).keys())) {
      if (key === 'photos') {
        const val = data.getAll(key)
        val.forEach(v => { if ((v as any).size) photos.push(v as File) })
      }
    }

    for (const file of photos) {
      const fileName = `clubs/${club.id}/gallery-${Date.now()}-${file.name}`
      const { error: uploadError } = await supabase.storage.from('club-logos').upload(fileName, file, { upsert: false })
      if (!uploadError) {
        const { data: urlData } = await supabase.storage.from('club-logos').getPublicUrl(fileName)
        const publicUrl = (urlData as any)?.publicUrl || undefined
        if (publicUrl) {
          await prisma.clubGalleryImage.create({ data: { clubId: club.id, imageUrl: publicUrl, caption: '' } })
        }
      }
    }

    return NextResponse.json({ success: true, club })
  } catch (error) {
    console.error('Admin club create error:', error)
    return NextResponse.json({ error: 'Failed to create club', details: error instanceof Error ? error.message : String(error) }, { status: 500 })
  }
}
