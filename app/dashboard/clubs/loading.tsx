export default function Loading() {
  return (
    <div className="min-h-screen bg-black text-white p-6">
      <div className="max-w-7xl mx-auto">
        <div className="h-10 w-64 bg-gray-800 rounded-lg animate-pulse mb-8"></div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="bg-gray-900 rounded-lg overflow-hidden shadow-lg">
              <div className="p-6">
                <div className="flex items-center space-x-4 mb-4">
                  <div className="w-16 h-16 rounded-full bg-gray-800 animate-pulse"></div>
                  <div className="space-y-2">
                    <div className="h-5 w-32 bg-gray-800 rounded animate-pulse"></div>
                    <div className="h-3 w-24 bg-gray-800 rounded animate-pulse"></div>
                  </div>
                </div>
                
                <div className="space-y-2 mb-4">
                  <div className="h-3 w-full bg-gray-800 rounded animate-pulse"></div>
                  <div className="h-3 w-3/4 bg-gray-800 rounded animate-pulse"></div>
                </div>
                
                <div className="flex flex-wrap gap-2 mb-4">
                  <div className="h-6 w-16 bg-gray-800 rounded-full animate-pulse"></div>
                  <div className="h-6 w-20 bg-gray-800 rounded-full animate-pulse"></div>
                  <div className="h-6 w-14 bg-gray-800 rounded-full animate-pulse"></div>
                </div>
                
                <div className="flex justify-between items-center mt-6">
                  <div className="h-4 w-24 bg-gray-800 rounded animate-pulse"></div>
                  <div className="h-4 w-20 bg-gray-800 rounded animate-pulse"></div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
