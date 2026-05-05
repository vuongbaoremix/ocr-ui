/** Quadrilateral bounding box: 4 corner points (top-left → top-right → bottom-right → bottom-left) */
export interface BoundingBox {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  x3: number;
  y3: number;
  x4: number;
  y4: number;
}

export interface OcrWord {
  text: string;
  box: BoundingBox;
  confidence: number;
}

export interface OcrLine {
  text: string;
  box: BoundingBox;
  words: OcrWord[];
}

export interface OcrResult {
  fullText: string;
  textAngle: number;
  lines: OcrLine[];
}

export interface ParsedResponse {
  /** Raw extracted text (from X-TIKA:content HTML body) */
  extractedText: string;
  /** OCR result with bounding boxes (only for images) */
  ocrResult: OcrResult | null;
  /** Whether the uploaded file is an image */
  isImage: boolean;
  /** File metadata from response */
  metadata: Record<string, string | string[]>;
  /** Image dimensions (only for images) */
  imageWidth?: number;
  imageHeight?: number;
}

export interface UploadState {
  status: 'idle' | 'uploading' | 'success' | 'error';
  progress: number;
  file: File | null;
  fileUrl: string | null;
  result: ParsedResponse | null;
  error: string | null;
}
