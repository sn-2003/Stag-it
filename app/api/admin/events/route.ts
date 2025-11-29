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

export async function POST(request: NextRequest) {
  try {
    const check = await ensureAdmin(request)
    if (!check.ok) return check.res
    const data = await request.formData()
    const title = data.get('title') as string | null
    const clubId = data.get('clubId') as string | null
    const description = data.get('description') as string | null
    const eventDateStr = data.get('eventDate') as string | null
    const startTime = data.get('startTime') as string | null
    const endTime = data.get('endTime') as string | null
    const maxCapacityStr = data.get('maxCapacity') as string | null
    const eventType = (data.get('eventType') as string | null) || 'REGULAR'
    const paymentMethod = (data.get('paymentMethod') as string | null) || 'PHONEPE'
    const whatsappNumber = (data.get('whatsappNumber') as string | null) || null
    const ageRestrictionStr = (data.get('ageRestriction') as string | null) || null

    const categoriesRaw = data.get('categories') as string | null
    const ticketTypesRaw = data.get('ticketTypes') as string | null

    if (!title || !clubId || !eventDateStr) return NextResponse.json({ error: 'Missing fields' }, { status: 400 })

    const eventDate = new Date(eventDateStr)
    const maxCapacity = maxCapacityStr ? parseInt(maxCapacityStr) : undefined
    const ageRestriction = ageRestrictionStr ? parseInt(ageRestrictionStr) : undefined

    // Parse categories (expect JSON array string)
    let categories: string[] = []
    try {
      if (categoriesRaw) categories = JSON.parse(categoriesRaw)
    } catch (e) {
      // fallback to comma list
      categories = categoriesRaw ? categoriesRaw.split(',').map(s => s.trim()).filter(Boolean) : []
    }

    // Parse ticket types (expect JSON array string)
    let ticketTypes: Array<any> = []
    try {
      if (ticketTypesRaw) ticketTypes = JSON.parse(ticketTypesRaw)
    } catch (e) {
      ticketTypes = []
    }

    // Basic validations
    if (!Array.isArray(categories) || categories.length === 0) {
      return NextResponse.json({ error: 'At least one category is required' }, { status: 400 })
    }
    if (!Array.isArray(ticketTypes) || ticketTypes.length === 0) {
      return NextResponse.json({ error: 'At least one ticket type is required' }, { status: 400 })
    }

    // Normalize category names
    const normalizedCategories = categories.map((c: string) => {
      const t = c.trim()
      return t.charAt(0).toUpperCase() + t.slice(1).toLowerCase()
    })

    // Create or connect categories and event/ticket types in a transaction
    const created = await prisma.$transaction(async (prismaTx) => {
      // Create missing categories
      const existingCategories = await prismaTx.category.findMany({ where: { name: { in: normalizedCategories } } })
      const existingNames = new Set(existingCategories.map(c => c.name))
      const toCreate = normalizedCategories.filter(n => !existingNames.has(n)).map(n => ({ name: n, description: n }))
      if (toCreate.length > 0) {
        await prismaTx.category.createMany({ data: toCreate, skipDuplicates: true })
      }

      const allCategories = await prismaTx.category.findMany({ where: { name: { in: normalizedCategories } } })

      const categoryConnections = allCategories.map(cat => ({ categoryId: cat.id }))

      const evt = await prismaTx.event.create({
        data: {
          clubId,
          title,
          description: description || undefined,
          eventDate,
          startTime: startTime || '',
          endTime: endTime || undefined,
          maxCapacity: maxCapacity || undefined,
          eventType: eventType as any,
          status: 'PUBLISHED',
          isActive: true,
          paymentMethod,
          whatsappNumber: paymentMethod === 'WHATSAPP' ? whatsappNumber : null,
          ageRestriction: ageRestriction || undefined,
          categories: {
            create: categoryConnections.map(conn => ({ assignedAt: new Date(), category: { connect: { id: conn.categoryId } } }))
          },
          ticketTypes: {
            create: ticketTypes.map((t: any) => ({
              name: t.name,
              description: t.description || '',
              price: new Decimal(t.price || 0),
              maxQuantity: t.maxQuantity ? Number(t.maxQuantity) : null,
              isActive: true
            }))
          }
        },
        include: { ticketTypes: true, categories: { include: { category: true } } }
      })

      return evt
    }, { timeout: 10000 })

    // handle image upload after event creation
    const imageEntry = data.get('image') as File | null
    if (imageEntry && (imageEntry as any).size) {
      const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
      const file = imageEntry as File
      const fileName = `events/${created.id}/image-${Date.now()}-${file.name}`
      const { error: uploadError } = await supabase.storage.from('event-images').upload(fileName, file, { upsert: false })
      if (!uploadError) {
        const { data: urlData } = await supabase.storage.from('event-images').getPublicUrl(fileName)
        const publicUrl = (urlData as any)?.publicUrl || undefined
        if (publicUrl) await prisma.event.update({ where: { id: created.id }, data: { imageUrl: publicUrl } })
      }
    }

    return NextResponse.json({ success: true, event: created })
  } catch (error) {
    console.error('Admin event create error:', error)
    return NextResponse.json({ error: 'Failed to create event', details: error instanceof Error ? error.message : String(error) }, { status: 500 })
  }
}
