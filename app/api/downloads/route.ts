import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

// Simple download counter using a JSON file for now
// You can later upgrade to a database if needed
const DOWNLOAD_COUNT_FILE = './downloads-count.json'

// Simple in-memory counter (will reset on server restart)
let downloadCount = 0

export async function GET() {
  try {
    // For now, return a simple count
    // In production, you might want to store this in a database
    return NextResponse.json({ count: downloadCount })
  } catch (error) {
    console.error('Error getting download count:', error)
    return NextResponse.json({ count: 0 })
  }
}

export async function POST() {
  try {
    // Increment the download count
    downloadCount++
    
    // Log the download (you can add more tracking here)
    console.log(`Download #${downloadCount} at ${new Date().toISOString()}`)
    
    return NextResponse.json({ 
      count: downloadCount,
      message: 'Download counted successfully'
    })
  } catch (error) {
    console.error('Error counting download:', error)
    return NextResponse.json({ error: 'Failed to count download' }, { status: 500 })
  }
}
