# Bundle Optimization Guide for Stag-it

## Current Bundle Analysis
The project already has several optimizations in place:
- `optimizePackageImports` for tree shaking
- SWC minification enabled
- Bundle analyzer configured

## Bundle Analysis Commands

### 1. Analyze Current Bundle
```bash
npm run build:analyze
```

This will generate a detailed report of your bundle size and show you which packages are taking up the most space.

### 2. Check Production Build Size
```bash
npm run build
```

## Optimization Strategies

### 1. Code Splitting
Next.js automatically splits code by route, but you can optimize further:

#### Dynamic Imports for Large Components
```tsx
// Instead of:
import HeavyComponent from './HeavyComponent'

// Use:
const HeavyComponent = dynamic(() => import('./HeavyComponent'), {
  loading: () => <div>Loading...</div>,
  ssr: false // Disable SSR if not needed
})
```

#### Lazy Loading Routes
Next.js already does this automatically, but ensure you're not blocking it:

```tsx
// Good - automatic code splitting
import Link from 'next/link'

<Link href="/dashboard">Dashboard</Link>

// Bad - prevents code splitting
const router = useRouter()
router.push('/dashboard')
```

### 2. Package Optimization

#### Large Dependencies to Review
Based on the package.json, these packages might contribute to bundle size:

1. **Lucide React** (0.454.0) - Icon library
   - Consider tree shaking specific icons
   - Use `lucide-react/icons` instead of full import

2. **Framer Motion** (12.23.12) - Animation library
   - Lazy load animation components
   - Consider lighter alternatives for simple animations

3. **Radix UI** - Multiple UI components
   - Already optimized with `optimizePackageImports`
   - Consider if all components are necessary

4. **Socket.io** - Real-time communication
   - Already code split by Next.js
   - Consider dynamic import if not used on all pages

#### Icon Optimization Example
```tsx
// Instead of importing all icons:
import { Star, MapPin, Users } from 'lucide-react'

// Import specific icons (smaller bundle):
import Star from 'lucide-react/icons/star'
import MapPin from 'lucide-react/icons/map-pin'
import Users from 'lucide-react/icons/users'
```

### 3. Third-Party Libraries

#### Chart/Graph Libraries
- **Recharts** is already included and relatively lightweight
- Consider dynamic import for chart components:

```tsx
const ChartComponent = dynamic(() => import('recharts').then(mod => mod.LineChart), {
  ssr: false,
  loading: () => <div>Loading chart...</div>
})
```

#### Date Handling
- **date-fns** (4.1.0) is already a good choice (tree-shakeable)
- Ensure you're importing only needed functions:

```tsx
// Good:
import { format, addDays } from 'date-fns'

// Bad:
import * as dateFns from 'date-fns'
```

### 4. CSS Optimization

#### Tailwind CSS
- Already configured with good practices
- Consider PurgeCSS for unused styles (already handled by Tailwind)

#### CSS-in-JS
- If using any CSS-in-JS libraries, ensure they're optimized
- Consider styled-components or emotion with SSR support

### 5. Font Optimization

#### Geist Font
- Already using Geist which is optimized
- Consider `next/font` for better font loading:

```tsx
// next.config.mjs is already optimized
// Ensure fonts are properly loaded in layout.tsx
```

## Implementation Steps

### 1. Run Bundle Analysis
```bash
npm run build:analyze
```

### 2. Identify Large Packages
Look for:
- Packages > 100KB
- Duplicate dependencies
- Unused imports

### 3. Apply Optimizations
- Implement dynamic imports for large components
- Optimize icon imports
- Add lazy loading where appropriate

### 4. Test Performance
```bash
npm run build
npm run start
```

Then run Lighthouse audit to measure improvements.

## Expected Results

After optimization, expect:
- 20-40% reduction in initial bundle size
- Faster page load times
- Better Time to Interactive (TTI)
- Improved Lighthouse performance score

## Monitoring

### Regular Bundle Checks
Add this to your CI/CD:
```bash
npm run build:analyze
```

### Performance Budget
Set up performance budgets in your CI:
- Initial bundle size < 500KB
- Total page size < 2MB
- First Contentful Paint < 1.5s

## Next Steps

1. Run bundle analysis to identify specific optimization opportunities
2. Implement dynamic imports for heavy components
3. Optimize icon and utility library imports
4. Set up continuous monitoring of bundle size
5. Regular performance audits with Lighthouse
