import CameraTest from '@/components/test/camera-test';

export default function CameraTestPage() {
  return (
    <main className="min-h-screen p-4">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-3xl font-bold mb-6">Camera Test Page</h1>
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-lg">
          <CameraTest />
        </div>
        <div className="mt-6 p-4 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg">
          <h2 className="font-semibold mb-2">Troubleshooting Tips:</h2>
          <ul className="list-disc pl-5 space-y-1 text-sm">
            <li>Make sure you've allowed camera permissions when prompted</li>
            <li>The page must be served over HTTPS (except for localhost)</li>
            <li>Try using a different browser if the issue persists</li>
            <li>Check that no other application is using the camera</li>
          </ul>
        </div>
      </div>
    </main>
  );
}
