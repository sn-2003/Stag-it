import crypto from 'crypto'

/**
 * Generate a 6-digit OTP code
 */
export function generateOTP(): string {
  return crypto.randomInt(100000, 999999).toString()
}

/**
 * Generate OTP expiration time (10 minutes from now)
 */
export function generateOTPExpiry(): Date {
  const now = new Date()
  now.setMinutes(now.getMinutes() + 10) // OTP expires in 10 minutes
  return now
}

/**
 * Check if OTP is expired
 */
export function isOTPExpired(expiresAt: Date): boolean {
  return new Date() > expiresAt
}

/**
 * Verify OTP code
 */
export function verifyOTP(otp: string, storedOTP: string, expiresAt: Date): boolean {
  if (!otp || !storedOTP || isOTPExpired(expiresAt)) {
    return false
  }
  return otp === storedOTP
}
