import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { createClient } from '@supabase/supabase-js'
import { getCurrentUser } from '@/lib/auth-helper'
import { Decimal } from '@prisma/client/runtime/library'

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

    const title = maybe('title')
    const description = maybe('description')
    const eventDateStr = maybe('eventDate')
    const startTime = maybe('startTime')
    const endTime = maybe('endTime')
    const maxCapacityStr = maybe('maxCapacity')
    const eventType = maybe('eventType')
    const paymentMethod = maybe('paymentMethod')
    const whatsappNumber = maybe('whatsappNumber')
    const ageRestrictionStr = maybe('ageRestriction')

    if (title) updates.title = title
    if (description !== undefined) updates.description = description
    if (eventDateStr) updates.eventDate = new Date(eventDateStr)
    if (startTime !== undefined) updates.startTime = startTime || ''
    if (endTime !== undefined) updates.endTime = endTime || null
    if (maxCapacityStr) updates.maxCapacity = parseInt(maxCapacityStr)
    if (eventType) updates.eventType = eventType as any
    if (paymentMethod) updates.paymentMethod = paymentMethod
    if (whatsappNumber !== undefined) updates.whatsappNumber = whatsappNumber || null
    if (ageRestrictionStr) updates.ageRestriction = parseInt(ageRestrictionStr)

    await prisma.event.update({ where: { id }, data: updates })

    // handle categories and ticketTypes if provided
    const categoriesRaw = data.get('categories') as string | null
    const ticketTypesRaw = data.get('ticketTypes') as string | null

    if (categoriesRaw) {
      let categories: string[] = []
      try { categories = JSON.parse(categoriesRaw) } catch (e) { categories = categoriesRaw.split(',').map(s => s.trim()).filter(Boolean) }
      const normalizedCategories = categories.map(c => { const t = c.trim(); return t.charAt(0).toUpperCase() + t.slice(1).toLowerCase() })

      // create missing categories
      const existing = await prisma.category.findMany({ where: { name: { in: normalizedCategories } } })
      const existingNames = new Set(existing.map(c => c.name))
      const toCreate = normalizedCategories.filter(n => !existingNames.has(n)).map(n => ({ name: n, description: n }))
      if (toCreate.length > 0) await prisma.category.createMany({ data: toCreate, skipDuplicates: true })

      const allCats = await prisma.category.findMany({ where: { name: { in: normalizedCategories } } })

      // delete existing assignments and recreate
      await prisma.eventCategory.deleteMany({ where: { eventId: id } })
      if (allCats.length > 0) {
        await prisma.event.update({ where: { id }, data: { categories: { create: allCats.map(c => ({ assignedAt: new Date(), category: { connect: { id: c.id } } })) } } })
      }
    }

    if (ticketTypesRaw) {
      let ticketTypes: Array<any> = []
      try { ticketTypes = JSON.parse(ticketTypesRaw) } catch (e) { ticketTypes = [] }
      if (Array.isArray(ticketTypes)) {
        // remove existing ticket types (note: this will remove sales associations)
        await prisma.ticketType.deleteMany({ where: { eventId: id } })
        if (ticketTypes.length > 0) {
          await prisma.ticketType.createMany({ data: ticketTypes.map((t: any) => ({
            id: t.id || undefined,
            eventId: id,
            name: t.name,
            description: t.description || '',
            price: t.price ? String(t.price) : '0',
            maxQuantity: t.maxQuantity ? Number(t.maxQuantity) : null,
            isActive: true
          })), skipDuplicates: true })
        }
      }
    }

    // handle image
    const imageEntry = data.get('image') as File | null
    if (imageEntry && (imageEntry as any).size) {
      const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
      const file = imageEntry as File
      const fileName = `events/${id}/image-${Date.now()}-${file.name}`
      const { error: uploadError } = await supabase.storage.from('event-images').upload(fileName, file, { upsert: false })
      if (!uploadError) {
        const { data: urlData } = await supabase.storage.from('event-images').getPublicUrl(fileName)
        const publicUrl = (urlData as any)?.publicUrl || undefined
        if (publicUrl) await prisma.event.update({ where: { id }, data: { imageUrl: publicUrl } })
      }
    }

    const updated = await prisma.event.findUnique({ where: { id } })
    return NextResponse.json({ success: true, event: updated })
  } catch (error) {
    console.error('Admin event update error:', error)
    return NextResponse.json({ error: 'Failed to update', details: error instanceof Error ? error.message : String(error) }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const check = await ensureAdmin(request)
    if (!check.ok) return check.res

    const id = params.id
    const body = await request.json().catch(() => ({}))
    if (body && body.action === 'delete-event') {
      const ev = await prisma.event.findUnique({ where: { id } })
      if (!ev) return NextResponse.json({ error: 'Event not found' }, { status: 404 })

      // remove image
      if (ev.imageUrl) {
        try {
          const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
          const marker = '/object/public/event-images/'
          const idx = ev.imageUrl.indexOf(marker)
          if (idx !== -1) {
            const path = ev.imageUrl.substring(idx + marker.length)
            await supabase.storage.from('event-images').remove([path])
          }
        } catch (err) {
          console.warn('Failed to remove event image from supabase', err)
        }
      }

      await prisma.event.delete({ where: { id } })
      return NextResponse.json({ success: true })
    }

    return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  } catch (error) {
    console.error('Admin event delete error:', error)
    return NextResponse.json({ error: 'Failed to delete', details: error instanceof Error ? error.message : String(error) }, { status: 500 })
  }
}
