# Image Optimization Guide for Stag-it

## Current Issues
- Large logo file: `stag-it-logo.png` (1.3MB) - needs optimization
- Missing responsive image sizes
- No WebP/AVIF formats being utilized effectively

## Optimization Steps

### 1. Logo Optimization
The main logo file is 1.3MB which is too large for web use. Here's how to optimize it:

#### Using Squoosh.app (Recommended)
1. Go to https://squoosh.app
2. Upload `stag-it-logo.png`
3. Set quality to 80-85%
4. Choose WebP format
5. Resize to appropriate dimensions (max 400px width for most uses)
6. Download and replace the original

#### Command Line Alternative
```bash
# Install sharp if not already installed
npm install sharp

# Create optimization script
```

### 2. Next.js Image Component Usage
Always use the Next.js Image component with proper sizing:

```tsx
import Image from 'next/image'

// Good - with proper sizing
<Image
  src="/stag-it-logo.png"
  alt="Stag-it Logo"
  width={200}
  height={60}
  sizes="(max-width: 768px) 150px, 200px"
  priority={false}
  loading="lazy"
/>

// Bad - without proper sizing
<img src="/stag-it-logo.png" alt="Stag-it Logo" />
```

### 3. Responsive Images
For different screen sizes, use multiple image sources:

```tsx
<Image
  src="/stag-it-logo.png"
  alt="Stag-it Logo"
  width={200}
  height={60}
  sizes="(max-width: 640px) 120px, (max-width: 1024px) 160px, 200px"
  quality={85}
/>
```

### 4. Image Formats
Next.js automatically converts images to WebP/AVIF when the browser supports it. Ensure your config has:

```javascript
// next.config.mjs
images: {
  formats: ['image/webp', 'image/avif'],
  // ... other config
}
```

### 5. Lazy Loading
Set `priority={false}` and `loading="lazy"` for non-critical images:

```tsx
<Image
  src="/club-cover.jpg"
  alt="Club Cover"
  width={400}
  height={300}
  loading="lazy"
  priority={false}
/>
```

### 6. Critical Images
For above-the-fold images, use `priority={true}`:

```tsx
<Image
  src="/hero-image.jpg"
  alt="Hero"
  width={1200}
  height={600}
  priority={true}
/>
```

## Implementation Checklist

- [ ] Optimize `stag-it-logo.png` (reduce from 1.3MB to <100KB)
- [ ] Add proper width/height to all Image components
- [ ] Implement responsive sizes for all images
- [ ] Set appropriate priority and loading attributes
- [ ] Use WebP format where possible
- [ ] Add placeholder images for better loading experience

## Performance Monitoring

Use the bundle analyzer to check image sizes:
```bash
npm run build:analyze
```

Check Lighthouse scores for image optimization:
1. Open Chrome DevTools
2. Go to Lighthouse tab
3. Run audit
4. Check "Optimize images" recommendation

## Expected Results

After optimization, expect:
- 70-90% reduction in image file sizes
- Faster page load times
- Better Lighthouse scores
- Improved user experience, especially on mobile networks
