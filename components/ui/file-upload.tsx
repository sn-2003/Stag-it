"use client"

import { useState, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Upload, X, Image as ImageIcon, Loader2 } from "lucide-react"
import Image from "next/image"

interface FileUploadProps {
  onUpload: (file: File) => Promise<{ success: boolean; url?: string; error?: string }>
  currentImageUrl?: string
  accept?: string
  maxSize?: number
  className?: string
  placeholder?: string
  /**
   * Aspect ratio for the image container
   * - 'square': 1:1 ratio
   * - 'video': 16:9 ratio
   * - 'auto': Use image's native aspect ratio
   * - A number: Custom aspect ratio (width/height, e.g., 4/3 for 4:3)
   */
  aspectRatio?: "square" | "video" | "auto" | number
}

export function FileUpload({
  onUpload,
  currentImageUrl,
  accept = "image/*",
  maxSize = 5 * 1024 * 1024, // 5MB
  className,
  placeholder = "Click to upload or drag and drop",
  aspectRatio = "auto"
}: FileUploadProps) {
  const [isUploading, setIsUploading] = useState(false)
  const [previewUrl, setPreviewUrl] = useState<string | null>(currentImageUrl || null)
  const [error, setError] = useState<string>("")
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFileSelect = async (file: File) => {
    setError("")
    
    // Validate file size
    if (file.size > maxSize) {
      setError(`File too large. Maximum size is ${Math.round(maxSize / 1024 / 1024)}MB`)
      return
    }

    // Create preview
    const objectUrl = URL.createObjectURL(file)
    setPreviewUrl(objectUrl)
    setIsUploading(true)

    try {
      const result = await onUpload(file)
      
      if (result.success && result.url) {
        setPreviewUrl(result.url)
      } else {
        setError(result.error || "Upload failed")
        setPreviewUrl(currentImageUrl || null)
      }
    } catch (error) {
      console.error("Upload error:", error)
      setError("Upload failed. Please try again.")
      setPreviewUrl(currentImageUrl || null)
    } finally {
      setIsUploading(false)
      // Clean up object URL
      URL.revokeObjectURL(objectUrl)
    }
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    const files = Array.from(e.dataTransfer.files)
    if (files.length > 0) {
      handleFileSelect(files[0])
    }
  }

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || [])
    if (files.length > 0) {
      handleFileSelect(files[0])
    }
  }

  const removeImage = () => {
    setPreviewUrl(null)
    setError("")
    if (fileInputRef.current) {
      fileInputRef.current.value = ""
    }
  }

  const getAspectRatioStyle = () => {
    if (typeof aspectRatio === 'number') {
      return { aspectRatio: `${aspectRatio}` }
    }
    
    switch (aspectRatio) {
      case "square":
        return { aspectRatio: '1/1' }
      case "video":
        return { aspectRatio: '16/9' }
      case "auto":
      default:
        return {}
    }
  }

  return (
    <div className={className}>
      <input
        ref={fileInputRef}
        type="file"
        accept={accept}
        onChange={handleFileInputChange}
        className="hidden"
      />

      {previewUrl ? (
        <Card className="bg-white/5 border-purple-500/20 backdrop-blur-sm overflow-hidden">
          <CardContent className="p-0 relative">
            <div className="relative min-h-[200px]" style={getAspectRatioStyle()}>
              <div className="relative w-full h-full">
                <Image
                  src={previewUrl}
                  alt="Preview"
                  fill
                  className="object-contain"
                  style={{
                    backgroundColor: 'rgba(0, 0, 0, 0.05)',
                    objectFit: 'contain',
                    padding: '1rem'
                  }}
                />
              </div>
              {isUploading && (
                <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                  <div className="bg-white/10 backdrop-blur-sm rounded-lg p-4 flex items-center gap-2">
                    <Loader2 className="w-5 h-5 animate-spin text-white" />
                    <span className="text-white">Uploading...</span>
                  </div>
                </div>
              )}
              <Button
                type="button"
                variant="destructive"
                size="sm"
                className="absolute top-2 right-2"
                onClick={removeImage}
                disabled={isUploading}
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card
          className="bg-white/5 border-purple-500/20 backdrop-blur-sm border-dashed hover:bg-white/10 transition-colors cursor-pointer"
          onDrop={handleDrop}
          onDragOver={(e) => e.preventDefault()}
          onClick={() => fileInputRef.current?.click()}
        >
          <CardContent className="p-8 text-center">
            <div className="flex flex-col items-center gap-4">
              <div className="p-4 bg-purple-500/10 rounded-full">
                <Upload className="w-8 h-8 text-purple-400" />
              </div>
              <div>
                <p className="text-white font-medium mb-1">{placeholder}</p>
                <p className="text-gray-400 text-sm">
                  Supports JPEG, PNG, WebP up to {Math.round(maxSize / 1024 / 1024)}MB
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                className="border-purple-500/50 text-purple-400 hover:bg-purple-500/10 bg-transparent"
                disabled={isUploading}
              >
                <ImageIcon className="w-4 h-4 mr-2" />
                Choose File
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {error && (
        <div className="mt-2 text-red-400 text-sm bg-red-500/10 border border-red-500/20 rounded-lg p-3">
          {error}
        </div>
      )}
    </div>
  )
}