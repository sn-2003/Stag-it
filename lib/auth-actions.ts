"use server"

import { prisma } from "@/lib/prisma"
import bcrypt from "bcryptjs"
import { redirect } from "next/navigation"
import { signIn as nextAuthSignIn } from "next-auth/react"

export async function signIn(prevState: any, formData: FormData) {
  if (!formData) {
    return { error: "Form data is missing" }
  }

  const email = formData.get("email")
  const password = formData.get("password")

  if (!email || !password) {
    return { error: "Email and password are required" }
  }

  try {
    const user = await prisma.user.findUnique({
      where: { email: email.toString() }
    })

    if (!user || !user.password) {
      return { error: "Invalid email or password" }
    }

    const isPasswordValid = await bcrypt.compare(
      password.toString(),
      user.password
    )

    if (!isPasswordValid) {
      return { error: "Invalid email or password" }
    }

    return { success: true }
  } catch (error) {
    console.error("Login error:", error)
    return { error: "An unexpected error occurred. Please try again." }
  }
}

export async function signUp(prevState: any, formData: FormData) {
  if (!formData) {
    return { error: "Form data is missing" }
  }

  const email = formData.get("email")
  const password = formData.get("password")
  const fullName = formData.get("fullName")

  if (!email || !password || !fullName) {
    return { error: "All fields are required" }
  }

  try {
    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email: email.toString() }
    })

    if (existingUser) {
      return { error: "User with this email already exists" }
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password.toString(), 12)

    // Create user
    const user = await prisma.user.create({
      data: {
        email: email.toString(),
        password: hashedPassword,
        fullName: fullName.toString(),
        name: fullName.toString(),
      }
    })


    return { success: "Account created successfully! You can now sign in." }
  } catch (error) {
    console.error("Sign up error:", error)
    return { error: "An unexpected error occurred. Please try again." }
  }
}

export async function signOut() {
  redirect("/auth/login")
}
