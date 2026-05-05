import { useState, useCallback } from 'react';
import { uploadFile } from '../services/api';
import type { UploadState } from '../types/ocr';

export function useOcr() {
  const [state, setState] = useState<UploadState>({
    status: 'idle',
    progress: 0,
    file: null,
    fileUrl: null,
    result: null,
    error: null,
  });

  const upload = useCallback(async (file: File) => {
    // Revoke previous file URL
    if (state.fileUrl) {
      URL.revokeObjectURL(state.fileUrl);
    }

    const fileUrl = URL.createObjectURL(file);

    setState((s) => ({
      ...s,
      status: 'uploading',
      progress: 0,
      file,
      fileUrl,
      error: null,
    }));

    try {
      const result = await uploadFile(file, (progress) => {
        setState((s) => ({ ...s, progress }));
      });

      setState((s) => ({
        ...s,
        status: 'success',
        progress: 100,
        result,
      }));
    } catch (err) {
      setState((s) => ({
        ...s,
        status: 'error',
        error: err instanceof Error ? err.message : 'Unknown error',
      }));
    }
  }, [state.fileUrl]);

  const reset = useCallback(() => {
    if (state.fileUrl) {
      URL.revokeObjectURL(state.fileUrl);
    }
    setState({
      status: 'idle',
      progress: 0,
      file: null,
      fileUrl: null,
      result: null,
      error: null,
    });
  }, [state.fileUrl]);

  return { state, upload, reset };
}
