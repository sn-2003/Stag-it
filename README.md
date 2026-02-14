# Stag-It - Find Your Match at Real Events 

The smarter way to date for Gen Z. Skip endless swiping and awkward first dates. Find someone going to the same party, concert, or college event. Meet naturally, connect authentically.

## Core Concept

**Dating should happen naturally.** Traditional dating apps are disconnected from how young people actually meet. We connect people through shared experiences at real events - where chemistry happens naturally.

## Key Features

- **Event Matchmaking**: Find someone going to the same party, concert, or college event. Match one-on-one before you arrive.
- **Stag System**: Need a +1 for that event? Find your perfect plus-one or volunteer to be someone's date.  
- **Pre-Event Icebreaker**: Chat before you meet. Break the ice, plan your meetup, and build chemistry before arriving.
- **Real People, Real Connections**: Verified profiles and real students. No catfishes, just genuine people looking to connect.
- **Event Discovery**: Browse parties, concerts, and college events. Find where your match will be tonight.
- **Smart & Safe Dating**: Meet at public events with verified people. Safer than blind dates, more natural than apps.

## Tech Stack

- **Frontend**: Next.js 15, React 19, TypeScript
- **Database**: PostgreSQL with Prisma ORM
- **Authentication**: NextAuth.js
- **Styling**: Tailwind CSS, shadcn/ui
- **Payments**: PhonePe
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