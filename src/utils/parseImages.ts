/**
 * Safe JSON parsing utility for product images
 * Handles both JSON arrays and single string values
 */
export function parseProductImages(imagesData: unknown): string[] {
  if (!imagesData) return []
  
  try {
    // If it's already a string, try to parse as JSON
    if (typeof imagesData === 'string') {
      const parsed: unknown = JSON.parse(imagesData)
      return Array.isArray(parsed) ? parsed.filter((value): value is string => typeof value === 'string') : typeof parsed === 'string' ? [parsed] : []
    }

    // If it's already an array, return it
    if (Array.isArray(imagesData)) {
      return imagesData.filter((value): value is string => typeof value === 'string')
    }

    // If it's an object, try to extract image property
    if (typeof imagesData === 'object') {
      return [imagesData.toString()]
    }

    return []
  } catch {
    // If parsing fails, treat as single string value
    return typeof imagesData === 'string' && imagesData.trim() ? [imagesData] : []
  }
}

/**
 * Get first image from product images
 */
export function getFirstProductImage(imagesData: unknown): string | undefined {
  const images = parseProductImages(imagesData)
  return images[0] || undefined
}
