import { parseApiResponse } from '../utils/parseOcrResult';
import type { ParsedResponse } from '../types/ocr';

const API_BASE = '/api';

/**
 * Upload a file to the Tika parser API via the nginx reverse proxy.
 * Sends the raw binary with the file's content-type as header.
 */
export async function uploadFile(
  file: File,
  onProgress?: (percent: number) => void
): Promise<ParsedResponse> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', `${API_BASE}/tika`);
    xhr.setRequestHeader('Accept', 'application/json');
    xhr.setRequestHeader('Content-Type', file.type || 'application/octet-stream');

    xhr.upload.addEventListener('progress', (e) => {
      if (e.lengthComputable && onProgress) {
        onProgress(Math.round((e.loaded / e.total) * 100));
      }
    });

    xhr.addEventListener('load', () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const data = JSON.parse(xhr.responseText);
          resolve(parseApiResponse(data, file.type));
        } catch (err) {
          reject(new Error('Failed to parse server response'));
        }
      } else {
        reject(new Error(`Upload failed: ${xhr.status} ${xhr.statusText}`));
      }
    });

    xhr.addEventListener('error', () => reject(new Error('Network error during upload')));
    xhr.addEventListener('abort', () => reject(new Error('Upload cancelled')));

    xhr.send(file);
  });
}
