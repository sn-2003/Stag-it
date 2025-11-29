import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { createClient } from '@supabase/supabase-js'
import { getCurrentUser } from '@/lib/auth-helper'

async function ensureAdmin(req: NextRequest) {
  const user = await getCurrentUser(req)
  if (!user?.id) return { ok: false, res: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) }
  const appUser = await prisma.user.findUnique({ where: { id: user.id }, select: { isAdmin: true } })
  if (!appUser || !appUser.isAdmin) return { ok: false, res: NextResponse.json({ error: 'Forbidden' }, { status: 403 }) }
  return { ok: true, user: { id: user.id } }
}

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const check = await ensureAdmin(request)
    if (!check.ok) return check.res

    const id = params.id
    const data = await request.formData()

    const updates: any = {}
    const maybe = (k: string) => {
      const v = data.get(k)
      return v === null ? undefined : String(v)
    }

    const name = maybe('name')
    const location = maybe('location')
    const address = maybe('address')
    const phone = maybe('phone')
    const description = maybe('description')
    const websiteUrl = maybe('websiteUrl')
    const instagramHandle = maybe('instagramHandle')
    const capacityStr = maybe('capacity')
    const licenseNumber = maybe('licenseNumber')
    const mapLink = maybe('mapLink')

    if (name) updates.name = name
    if (location) updates.location = location
    if (address) updates.address = address
    if (phone) updates.phone = phone
    if (description !== undefined) updates.description = description
    if (websiteUrl !== undefined) updates.websiteUrl = websiteUrl || null
    if (instagramHandle !== undefined) updates.instagramHandle = instagramHandle || null
    if (capacityStr) updates.capacity = parseInt(capacityStr)
    if (licenseNumber !== undefined) updates.licenseNumber = licenseNumber || null
    if (mapLink !== undefined) updates.mapLink = mapLink || null

    // Update club basic fields
    await prisma.club.update({ where: { id }, data: updates })

    // Setup supabase
    const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)

    // Handle logo
    const logoEntry = data.get('logo') as File | null
    if (logoEntry && (logoEntry as any).size) {
      const file = logoEntry as File
      const fileName = `clubs/${id}/logo-${Date.now()}-${file.name}`
      const { error: uploadError } = await supabase.storage.from('club-logos').upload(fileName, file, { upsert: false })
      if (!uploadError) {
        const { data: urlData } = await supabase.storage.from('club-logos').getPublicUrl(fileName)
        const publicUrl = (urlData as any)?.publicUrl || undefined
        if (publicUrl) await prisma.club.update({ where: { id }, data: { logoUrl: publicUrl } })
      }
    }

    // Handle cover
    const coverEntry = data.get('cover') as File | null
    if (coverEntry && (coverEntry as any).size) {
      const file = coverEntry as File
      const fileName = `clubs/${id}/cover-${Date.now()}-${file.name}`
      const { error: uploadError } = await supabase.storage.from('club-logos').upload(fileName, file, { upsert: false })
      if (!uploadError) {
        const { data: urlData } = await supabase.storage.from('club-logos').getPublicUrl(fileName)
        const publicUrl = (urlData as any)?.publicUrl || undefined
        if (publicUrl) await prisma.club.update({ where: { id }, data: { coverImageUrl: publicUrl } })
      }
    }

    // Handle new gallery photos
    const photos: File[] = []
    for (const key of Array.from((data as any).keys())) {
      if (key === 'photos') {
        const val = data.getAll(key)
        val.forEach(v => { if ((v as any).size) photos.push(v as File) })
      }
    }

    for (const file of photos) {
      const fileName = `clubs/${id}/gallery-${Date.now()}-${file.name}`
      const { error: uploadError } = await supabase.storage.from('club-logos').upload(fileName, file, { upsert: false })
      if (!uploadError) {
        const { data: urlData } = await supabase.storage.from('club-logos').getPublicUrl(fileName)
        const publicUrl = (urlData as any)?.publicUrl || undefined
        if (publicUrl) {
          await prisma.clubGalleryImage.create({ data: { clubId: id, imageUrl: publicUrl, caption: '' } })
        }
      }
    }

    const updated = await prisma.club.findUnique({ where: { id }, include: { galleryImages: true } })
    return NextResponse.json({ success: true, club: updated })
  } catch (error) {
    console.error('Admin club update error:', error)
    return NextResponse.json({ error: 'Failed to update club', details: error instanceof Error ? error.message : String(error) }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const check = await ensureAdmin(request)
    if (!check.ok) return check.res

    const id = params.id
    const body = await request.json().catch(() => ({}))

    // If action is delete-image, remove single gallery image (existing behavior)
    if (body && body.action === 'delete-image' && body.imageId) {
      const imageId = String(body.imageId)
      const image = await prisma.clubGalleryImage.findUnique({ where: { id: imageId } })
      if (!image) return NextResponse.json({ error: 'Image not found' }, { status: 404 })

      // Attempt to remove from Supabase storage
      const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
      try {
        const publicUrl: string = image.imageUrl
        const marker = '/object/public/club-logos/'
        let path = ''
        const idx = publicUrl.indexOf(marker)
        if (idx !== -1) {
          path = publicUrl.substring(idx + marker.length)
        }
        if (path) {
          await supabase.storage.from('club-logos').remove([path])
        }
      } catch (err) {
        console.warn('Failed to remove object from supabase, continuing to remove DB record', err)
      }

      await prisma.clubGalleryImage.delete({ where: { id: imageId } })
      return NextResponse.json({ success: true })
    }

    // If action is delete-club, remove all gallery images and club record
    if (body && body.action === 'delete-club') {
      const club = await prisma.club.findUnique({ where: { id }, include: { galleryImages: true } })
      if (!club) return NextResponse.json({ error: 'Club not found' }, { status: 404 })

      const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)

      // Remove gallery images from storage
      for (const img of club.galleryImages) {
        try {
          const publicUrl: string = img.imageUrl
          const marker = '/object/public/club-logos/'
          const idx = publicUrl.indexOf(marker)
          if (idx !== -1) {
            const path = publicUrl.substring(idx + marker.length)
            await supabase.storage.from('club-logos').remove([path])
          }
        } catch (err) {
          console.warn('Failed to remove gallery image from supabase for club', id, err)
        }
      }

      // Remove logo and cover if present
      try {
        if (club.logoUrl) {
          const marker = '/object/public/club-logos/'
          const idx = club.logoUrl.indexOf(marker)
          if (idx !== -1) {
            const path = club.logoUrl.substring(idx + marker.length)
            await supabase.storage.from('club-logos').remove([path])
          }
        }
      } catch (err) {
        console.warn('Failed to remove club logo from supabase', err)
      }

      try {
        if (club.coverImageUrl) {
          const marker = '/object/public/club-logos/'
          const idx = club.coverImageUrl.indexOf(marker)
          if (idx !== -1) {
            const path = club.coverImageUrl.substring(idx + marker.length)
            await supabase.storage.from('club-logos').remove([path])
          }
        }
      } catch (err) {
        console.warn('Failed to remove club cover from supabase', err)
      }

      // Delete club record (cascades to galleryImages)
      await prisma.club.delete({ where: { id } })
      return NextResponse.json({ success: true })
    }

    return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  } catch (error) {
    console.error('Admin club delete error:', error)
    return NextResponse.json({ error: 'Failed to delete', details: error instanceof Error ? error.message : String(error) }, { status: 500 })
  }
}
