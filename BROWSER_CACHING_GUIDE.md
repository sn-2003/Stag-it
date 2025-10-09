# Browser Caching Guide for Stag-it

This guide outlines the browser caching strategies implemented to improve page load times and reduce server load for the Stag-it website.

## Overview

Browser caching allows static assets and frequently accessed content to be stored locally in the user's browser, significantly reducing load times for repeat visits and improving overall performance.

## Implemented Caching Strategies

### 1. Static Assets (Images, Fonts, Icons)
- **Cache Duration**: 1 year (31536000 seconds)
- **Cache Type**: Immutable (content never changes)
- **File Types**: `.jpg`, `.jpeg`, `.png`, `.gif`, `.webp`, `.svg`, `.ico`, `.woff`, `.woff2`, `.ttf`, `.eot`
- **Headers**:
  ```
  Cache-Control: public, max-age=31536000, immutable
  CDN-Cache-Control: public, max-age=31536000, immutable
  ```

### 2. CSS and JavaScript Files
- **Cache Duration**: 30 days (2592000 seconds)
- **Stale-While-Revalidate**: 1 day (86400 seconds)
- **File Types**: `.css`, `.js`
- **Headers**:
  ```
  Cache-Control: public, max-age=2592000, stale-while-revalidate=86400
  CDN-Cache-Control: public, max-age=2592000, stale-while-revalidate=86400
  ```

### 3. API Routes (GET requests)
- **Cache Duration**: 5 minutes (300 seconds)
- **Stale-While-Revalidate**: 1 minute (60 seconds)
- **Excluded Routes**: Authentication, payments, and webhook APIs
- **Headers** (for cacheable APIs):
  ```
  Cache-Control: public, max-age=300, stale-while-revalidate=60
  CDN-Cache-Control: public, max-age=300, stale-while-revalidate=60
  ```
- **Headers** (for sensitive APIs):
  ```
  Cache-Control: no-store, no-cache, must-revalidate
  Pragma: no-cache
  Expires: 0
  ```

### 4. Page Components
- **Cache Duration**: 2 minutes (120 seconds)
- **Stale-While-Revalidate**: 30 seconds
- **Applied to**: All non-API and non-Next.js internal routes
- **Headers**:
  ```
  Cache-Control: public, max-age=120, stale-while-revalidate=30
  CDN-Cache-Control: public, max-age=120, stale-while-revalidate=30
  ```

## Cache Header Explanation

### Cache-Control Directives

- `public`: Indicates the response can be cached by any cache (browser, CDN, etc.)
- `max-age`: Maximum time (in seconds) the resource is considered fresh
- `immutable`: Indicates the resource will never change, allowing browsers to skip revalidation
- `stale-while-revalidate`: Allows serving stale content while revalidating in the background
- `no-store`: Prevents caching of the response
- `no-cache`: Forces revalidation before using cached content
- `must-revalidate`: Requires revalidation when the resource becomes stale

### Additional Headers

- `CDN-Cache-Control`: Specific control for CDN caching
- `Pragma: no-cache`: Legacy header for HTTP/1.0 compatibility
- `Expires: 0`: Forces immediate expiration

## Implementation Details

The caching strategies are implemented in `middleware.ts` using Next.js middleware functionality. The middleware:

1. **Matches file patterns** to apply appropriate caching headers
2. **Handles different content types** with different caching strategies
3. **Excludes sensitive routes** from caching (auth, payments, webhooks)
4. **Maintains existing authentication logic** while adding caching

## Performance Benefits

### For Users
- **Faster repeat visits**: Static assets load instantly from browser cache
- **Reduced data usage**: Less bandwidth consumption for cached content
- **Better offline experience**: Cached content available even with poor connectivity
- **Improved perceived performance**: Pages load faster due to cached components

### For Server
- **Reduced server load**: Fewer requests for static assets and cached API responses
- **Lower bandwidth costs**: Less data transfer for cached content
- **Improved scalability**: Server can handle more concurrent users
- **Better response times**: Server focuses on dynamic content generation

## Testing and Validation

### Browser DevTools
1. Open Chrome DevTools (F12)
2. Go to Network tab
3. Check "Disable cache" to test without caching
4. Uncheck "Disable cache" to test with caching
5. Look for "Size" column showing "(from disk cache)" or "(from memory cache)"

### Cache Headers Verification
1. In Network tab, click on any request
2. Check the "Headers" tab
3. Verify `Cache-Control` and other cache-related headers

### Lighthouse Performance Audit
1. Run Lighthouse audit in Chrome DevTools
2. Check "Uses efficient cache policy" score
3. Review recommendations for further optimization

## Best Practices

### Cache Busting
- Use content-based file naming for assets that change
- Next.js automatically handles this for JS/CSS files
- For images, use versioned URLs when content changes

### Cache Invalidation
- Implement cache tags for API routes when data changes
- Use proper cache revalidation strategies
- Monitor cache hit rates and adjust accordingly

### Monitoring
- Track cache hit rates using analytics
- Monitor CDN performance metrics
- Regularly audit cache policies for effectiveness

## Troubleshooting

### Common Issues

1. **Content not updating**: Clear browser cache or use hard refresh (Ctrl+F5)
2. **API responses stale**: Check cache revalidation settings
3. **Authentication issues**: Verify sensitive routes are excluded from caching
4. **CDN caching problems**: Check CDN-Cache-Control headers

### Debug Commands

```bash
# Clear Next.js cache
npm run build

# Check cache headers
curl -I https://your-domain.com/your-route

# Monitor network requests
# Use browser DevTools Network tab
```

## Future Enhancements

### Service Worker Caching
- Implement service worker for advanced offline capabilities
- Cache API responses for offline functionality
- Background sync for data updates

### Advanced CDN Features
- Enable CDN edge caching for global distribution
- Implement cache warming for popular content
- Use CDN-specific features like Brotli compression

### Cache Analytics
- Implement cache hit rate monitoring
- Track cache performance metrics
- Set up alerts for cache-related issues

## Security Considerations

- Never cache sensitive user data
- Exclude authentication and payment routes from caching
- Use appropriate cache scopes (public vs private)
- Implement proper cache invalidation for user-specific content

This caching implementation provides a solid foundation for improving Stag-it's performance while maintaining security and data freshness.
