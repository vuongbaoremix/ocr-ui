import type { OcrResult, ParsedResponse } from '../types/ocr';

/**
 * Parse the X-OneOCR-Result JSON string from the API response.
 */
export function parseOcrResult(raw: string): OcrResult | null {
  try {
    return JSON.parse(raw) as OcrResult;
  } catch {
    console.warn('Failed to parse X-OneOCR-Result:', raw.slice(0, 200));
    return null;
  }
}

/**
 * Extract plain text from X-TIKA:content HTML string.
 */
export function extractTextFromHtml(html: string): string {
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');
  return doc.body?.textContent?.trim() ?? '';
}

/**
 * Determine if a Content-Type represents an image.
 */
export function isImageContentType(contentType: string): boolean {
  return /^image\//i.test(contentType);
}

/**
 * Parse the full API response JSON into a structured ParsedResponse.
 */
export function parseApiResponse(data: Record<string, unknown>, uploadedContentType: string): ParsedResponse {
  const tikaContent = (data['X-TIKA:content'] as string) ?? '';
  const ocrResultRaw = (data['X-OneOCR-Result'] as string) ?? '';
  const contentTypeOverride = (data['Content-Type-Override'] as string) ?? uploadedContentType;

  const isImage = isImageContentType(contentTypeOverride) || isImageContentType(uploadedContentType);
  const extractedText = tikaContent ? extractTextFromHtml(tikaContent) : '';
  const ocrResult = ocrResultRaw ? parseOcrResult(ocrResultRaw) : null;

  // Collect metadata (exclude large content fields)
  const excludeKeys = new Set(['X-TIKA:content', 'X-OneOCR-Result']);
  const metadata: Record<string, string | string[]> = {};
  for (const [key, value] of Object.entries(data)) {
    if (!excludeKeys.has(key)) {
      metadata[key] = value as string | string[];
    }
  }

  return {
    extractedText: ocrResult?.fullText ?? extractedText,
    ocrResult,
    isImage,
    metadata,
    imageWidth: data['width'] ? parseInt(data['width'] as string, 10) : undefined,
    imageHeight: data['height'] ? parseInt(data['height'] as string, 10) : undefined,
  };
}
