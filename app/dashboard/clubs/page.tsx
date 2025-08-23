import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { redirect } from "next/navigation"

export default async function ClubsPage() {
  console.log('ClubsPage: Starting')
  const session = await getServerSession(authOptions)
  console.log('Session:', session ? 'Found' : 'Not found')

  if (!session?.user) {
    console.log('No session, redirecting to login')
    redirect("/auth/login")
  }

  // Simple test data
  const testClubs = [
    {
      id: '1',
      name: 'Test Club',
      location: 'Test Location',
      description: 'This is a test club',
      logoUrl: null,
      musicGenres: ['Test', 'Music'],
      _count: {
        events: 5
      }
    }
  ]

  return (
    <div className="min-h-screen bg-black text-white p-6">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-3xl font-bold mb-8">Test Clubs</h1>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {testClubs.map((club) => (
            <div key={club.id} className="bg-gray-900 rounded-lg overflow-hidden shadow-lg hover:shadow-xl transition-shadow">
              <div className="p-6">
                <div className="flex items-center space-x-4 mb-4">
                  <div className="w-16 h-16 rounded-full bg-gray-800 flex items-center justify-center text-2xl font-bold">
                    {club.name.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <h2 className="text-xl font-semibold">{club.name}</h2>
                    <p className="text-gray-400 text-sm">{club.location}</p>
                  </div>
                </div>
                
                <p className="text-gray-300 mb-4">{club.description}</p>
                
                <div className="flex flex-wrap gap-2 mb-4">
                  {club.musicGenres?.map((genre: string) => (
                    <span 
                      key={genre} 
                      className="px-2 py-1 bg-purple-900/50 text-purple-200 text-xs rounded-full"
                    >
                      {genre}
                    </span>
                  ))}
                </div>
                
                <div className="flex justify-between items-center text-sm text-gray-400">
                  <span>{club._count.events} upcoming events</span>
                  <button className="text-purple-400 hover:text-purple-300 font-medium">
                    View Club →
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
