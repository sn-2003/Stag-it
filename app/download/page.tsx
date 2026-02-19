'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Download, Shield, Mail, Instagram, AlertTriangle, CheckCircle, Smartphone, Users, Heart, TrendingUp } from 'lucide-react'
import LandingNavbar from '@/components/landing/navbar'
import LandingFooter from '@/components/landing/footer'
import FaqSection from '@/components/landing/faq'

export default function DownloadPage() {
  const [isDownloading, setIsDownloading] = useState(false)
  const [downloadProgress, setDownloadProgress] = useState(0)
  const [downloadCount, setDownloadCount] = useState(0)
  const [versionInfo, setVersionInfo] = useState({
    latestVersion: '1.1.0',
    releaseNotes: ''
  })

  // Fetch version info and download count on page load
  useEffect(() => {
    Promise.all([
      fetch('/api/downloads').then(res => res.json()),
      fetch('/api/app/version').then(res => res.json())
    ])
    .then(([downloadData, versionData]) => {
      setDownloadCount(downloadData.count || 0)
      setVersionInfo({
        latestVersion: versionData.latestVersion || '1.1.0',
        releaseNotes: versionData.releaseNotes || ''
      })
    })
    .catch(err => console.error('Failed to fetch data:', err))
  }, [])

  const handleDownload = async () => {
    setIsDownloading(true)
    setDownloadProgress(0)

    // Count the download
    try {
      await fetch('/api/downloads', { method: 'POST' })
      const response = await fetch('/api/downloads')
      const data = await response.json()
      setDownloadCount(data.count || 0)
    } catch (error) {
      console.error('Failed to count download:', error)
    }

    // Simulate download progress
    const progressInterval = setInterval(() => {
      setDownloadProgress(prev => {
        if (prev >= 90) {
          clearInterval(progressInterval)
          return 90
        }
        return prev + 10
      })
    }, 200)

    try {
      // Create download link with version
      const link = document.createElement('a')
      link.href = `/stag-it-v${versionInfo.latestVersion}.apk`
      link.download = `stag-it-v${versionInfo.latestVersion}.apk`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)

      // Complete progress
      setTimeout(() => {
        setDownloadProgress(100)
        setTimeout(() => {
          setIsDownloading(false)
          setDownloadProgress(0)
        }, 1000)
      }, 1000)
    } catch (error) {
      console.error('Download failed:', error)
      setIsDownloading(false)
      setDownloadProgress(0)
    }
  }

  return (
    <main>
      <LandingNavbar />
      
      <section className="bg-gradient-to-b from-white to-slate-50">
        <div className="mx-auto max-w-4xl px-6 py-16 sm:px-8 sm:py-24">
          {/* Header */}
          <div className="text-center">
            <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-rose-100">
              <Smartphone className="h-8 w-8 text-rose-600" />
            </div>
            <h1 className="text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
              Download the <span className="text-rose-600">Stag-it</span> Android App
            </h1>
            <p className="mt-6 text-lg leading-7 text-slate-600">
              Built exclusively for people who want to meet and vibe..
              <br />
              Connect, discover, and stay in the loop - all in one place.
            </p>
          </div>

          {/* Main Download Card */}
          <div className="mx-auto mt-12 max-w-2xl overflow-hidden rounded-3xl bg-white p-8 shadow-lg border border-slate-100">
            {/* App Preview */}
            <div className="mb-8 text-center">
              <div className="mx-auto h-48 w-24 rounded-2xl bg-gradient-to-b from-slate-800 to-slate-900 p-2 shadow-2xl">
                <div className="h-full w-full rounded-xl bg-gradient-to-br from-rose-500 to-pink-500 flex items-center justify-center">
                  <Heart className="h-12 w-12 text-white" />
                </div>
              </div>
            </div>

            {/* Installation Instructions */}
            <div className="mb-8">
              <h2 className="mb-4 text-xl font-semibold text-slate-900">📲 How to install</h2>
              <div className="space-y-3">
                <div className="flex items-start gap-3">
                  <div className="mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-rose-600 text-sm text-white">
                    1
                  </div>
                  <p className="text-slate-600">Tap the Download APK button below</p>
                </div>
                <div className="flex items-start gap-3">
                  <div className="mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-rose-600 text-sm text-white">
                    2
                  </div>
                  <p className="text-slate-600">Open the downloaded file</p>
                </div>
                <div className="flex items-start gap-3">
                  <div className="mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-rose-600 text-sm text-white">
                    3
                  </div>
                  <p className="text-slate-600">If prompted, allow "Install from this source"</p>
                </div>
                <div className="flex items-start gap-3">
                  <div className="mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-rose-600 text-sm text-white">
                    4
                  </div>
                  <p className="text-slate-600">Install and you're good to go 🎉</p>
                </div>
              </div>
            </div>

            {/* Security Notice */}
            <div className="mb-8 rounded-lg bg-amber-50 border border-amber-200 p-4">
              <div className="flex items-start gap-3">
                <AlertTriangle className="mt-0.5 h-5 w-5 text-amber-600 shrink-0" />
                <div>
                  <p className="text-sm text-amber-900 font-medium">Important Notice</p>
                  <p className="mt-1 text-sm text-slate-600">
                    Android may show a warning because this app is not downloaded from the Play Store.
                    This is normal. The app is safe and built by the official Stag-it team.
                  </p>
                </div>
              </div>
            </div>

            {/* Download Button */}
            <div className="text-center">
              <button
                onClick={handleDownload}
                disabled={isDownloading}
                className="inline-flex items-center rounded-md bg-rose-600 px-8 py-4 text-sm font-semibold text-white shadow hover:bg-rose-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
              >
                {isDownloading ? (
                  <div className="flex items-center gap-3">
                    <div className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                    <span>Downloading... {downloadProgress}%</span>
                  </div>
                ) : (
                  <div className="flex items-center gap-3">
                    <Download className="h-5 w-5" />
                    <span>Download Stag-it v{versionInfo.latestVersion} (Android APK)</span>
                  </div>
                )}
              </button>

              {/* App Info */}
              <div className="mt-4 text-sm text-slate-500">
                <p>Version: v{versionInfo.latestVersion} | Last updated: February 2025 | File size: ~85 MB</p>
              </div>

              {/* Progress Bar */}
              {isDownloading && (
                <div className="mt-4 w-full bg-slate-200 rounded-full h-2 overflow-hidden">
                  <div 
                    className="bg-rose-600 h-full transition-all duration-300 ease-out"
                    style={{ width: `${downloadProgress}%` }}
                  />
                </div>
              )}
            </div>
          </div>

          {/* Privacy & Support Section */}
          <div className="mt-12 grid gap-8 sm:grid-cols-2">
            <div className="overflow-hidden rounded-3xl bg-white p-6 shadow-lg border border-slate-100">
              <div className="flex items-center gap-3 mb-4">
                <Shield className="h-6 w-6 text-green-600" />
                <h3 className="text-lg font-semibold text-slate-900">🔐 Your privacy matters</h3>
              </div>
              <ul className="space-y-2 text-sm text-slate-600">
                <li className="flex items-start gap-2">
                  <CheckCircle className="h-4 w-4 text-green-600 mt-0.5 shrink-0" />
                  <span>We do not sell your data</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle className="h-4 w-4 text-green-600 mt-0.5 shrink-0" />
                  <span>Your information is used only to improve your experience</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle className="h-4 w-4 text-green-600 mt-0.5 shrink-0" />
                  <span>
                    Read our full{' '}
                    <Link href="/privacy" className="text-rose-600 hover:text-rose-700 underline">
                      Privacy Policy
                    </Link>
                  </span>
                </li>
              </ul>
            </div>

            <div className="overflow-hidden rounded-3xl bg-white p-6 shadow-lg border border-slate-100">
              <div className="flex items-center gap-3 mb-4">
                <Users className="h-6 w-6 text-blue-600" />
                <h3 className="text-lg font-semibold text-slate-900">🛠 Need help?</h3>
              </div>
              <p className="mb-4 text-sm text-slate-600">
                If you face any issues installing or using the app, reach out to us:
              </p>
              <div className="space-y-3">
                <a 
                  href="mailto:nikhil24112003@gmail.com" 
                  className="flex items-center gap-3 text-sm text-slate-600 hover:text-slate-900 transition-colors"
                >
                  <Mail className="h-4 w-4" />
                  <span>nikhil24112003@gmail.com</span>
                </a>
                <a 
                  href="https://www.instagram.com/stag_it.in" 
                  target="_blank" 
                  rel="noreferrer"
                  className="flex items-center gap-3 text-sm text-slate-600 hover:text-slate-900 transition-colors"
                >
                  <Instagram className="h-4 w-4" />
                  <span>@Stag-It</span>
                </a>
              </div>
            </div>
          </div>

          {/* Important Notice */}
          <div className="mt-8 overflow-hidden rounded-3xl bg-red-50 p-6 border border-red-100">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 text-red-600 shrink-0" />
              <div>
                <h3 className="text-lg font-semibold text-slate-900 mb-2">⚠️ Important</h3>
                <p className="text-sm text-slate-600">
                  This app is currently available only for Android.
                  iOS support coming soon 👀
                </p>
              </div>
            </div>
          </div>

          {/* Back to Home */}
          <div className="mt-12 text-center">
            <Link 
              href="/"
              className="inline-flex items-center gap-2 text-slate-600 hover:text-slate-900 transition-colors"
            >
              ← Back to Home
            </Link>
          </div>
        </div>
      </section>

      <FaqSection />

      <LandingFooter />
    </main>
  )
}
