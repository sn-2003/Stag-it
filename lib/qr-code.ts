import QRCode from "qrcode"

export interface TicketQRData {
  ticketId: string
  eventId: string
  userId: string
  timestamp: number
  signature: string
}

// Generate a secure signature for QR data
export function generateQRSignature(data: Omit<TicketQRData, "signature">): string {
  const payload = `${data.ticketId}-${data.eventId}-${data.userId}-${data.timestamp}`
  // In production, use a proper HMAC with a secret key
  return btoa(payload).slice(0, 16)
}

// Generate QR code data URL
export async function generateTicketQR(ticketId: string, eventId: string, userId: string): Promise<string> {
  const timestamp = Date.now()
  const qrData: TicketQRData = {
    ticketId,
    eventId,
    userId,
    timestamp,
    signature: generateQRSignature({ ticketId, eventId, userId, timestamp }),
  }

  const qrString = JSON.stringify(qrData)

  try {
    const qrCodeDataURL = await QRCode.toDataURL(qrString, {
      width: 300,
      margin: 2,
      color: {
        dark: "#000000",
        light: "#FFFFFF",
      },
    })
    return qrCodeDataURL
  } catch (error) {
    console.error("Error generating QR code:", error)
    throw new Error("Failed to generate QR code")
  }
}

// Verify QR code data
export function verifyQRSignature(data: TicketQRData): boolean {
  const expectedSignature = generateQRSignature({
    ticketId: data.ticketId,
    eventId: data.eventId,
    userId: data.userId,
    timestamp: data.timestamp,
  })
  return data.signature === expectedSignature
}

// Parse QR code string
export function parseQRData(qrString: string): TicketQRData | null {
  try {
    const data = JSON.parse(qrString) as TicketQRData
    if (!data.ticketId || !data.eventId || !data.userId || !data.signature) {
      return null
    }
    return data
  } catch {
    return null
  }
}
