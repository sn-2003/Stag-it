# Stag-It - Clubbing App

A modern clubbing and event management platform built with Next.js, Prisma, and NextAuth.

## Features

- **User Authentication**: Secure login/signup with NextAuth
- **Club Management**: Club registration, verification, and dashboard
- **Event Management**: Create, manage, and track events
- **Ticket System**: QR code-based ticketing with verification
- **Payment Integration**: Razorpay payment gateway
- **Analytics**: Club performance and event analytics
- **Responsive Design**: Mobile-first design with Tailwind CSS

## Tech Stack

- **Frontend**: Next.js 15, React 19, TypeScript
- **Database**: PostgreSQL with Prisma ORM
- **Authentication**: NextAuth.js
- **Styling**: Tailwind CSS, shadcn/ui
- **Payments**: Razorpay
- **QR Codes**: qrcode library

## Getting Started

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Set up environment variables**:
   Copy `.env.example` to `.env.local` and fill in your values.

3. **Set up database**:
   ```bash
   npx prisma generate
   npx prisma db push
   ```

4. **Run the development server**:
   ```bash
   npm run dev
   ```

## Database Schema

The app uses the following main entities:
- **Users**: User profiles and authentication
- **Clubs**: Club information and verification
- **Events**: Event details and management
- **Tickets**: QR code-based ticketing
- **Payments**: Payment tracking and verification
- **UserPreferences**: User preferences for recommendations

## API Routes

- `/api/auth/*` - NextAuth authentication
- `/api/club/*` - Club management
- `/api/user/*` - User profile management
- `/api/payments/*` - Payment processing
- `/api/tickets/*` - Ticket verification
- `/api/waitlist/*` - Waitlist management

## Environment Variables

See `.env.example` for required environment variables.