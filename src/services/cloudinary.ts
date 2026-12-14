export interface CloudinaryUploadResponse {
  asset_id: string;
  public_id: string;
  format: string;
  width: number;
  height: number;
  bytes: number;
  original_filename: string;
  secure_url: string;
  created_at: string;
}

export interface CloudinaryConfig {
  cloudName: string;
  uploadPreset: string;
}

export function getCloudinaryConfig(): CloudinaryConfig {
  const cloudName = (import.meta.env.VITE_CLOUDINARY_CLOUD_NAME ?? '').trim();
  const uploadPreset = (import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET ?? '').trim();
  return { cloudName, uploadPreset };
}

export function isCloudinaryConfigured(): boolean {
  const { cloudName, uploadPreset } = getCloudinaryConfig();
  return cloudName.length > 0 && uploadPreset.length > 0;
}

export interface UploadProgressPayload {
  progress: number;
  loadedBytes: number;
  totalBytes: number;
}

export function uploadImageToCloudinary(options: {
  file: File;
  onProgress?: (payload: UploadProgressPayload) => void;
  signal?: AbortSignal;
}): Promise<CloudinaryUploadResponse> {
  const { file, onProgress, signal } = options;
  const { cloudName, uploadPreset } = getCloudinaryConfig();

  if (!cloudName || !uploadPreset) {
    return Promise.reject(
      new Error(
        'Cloudinary is not configured. Set VITE_CLOUDINARY_CLOUD_NAME and VITE_CLOUDINARY_UPLOAD_PRESET in your .env file.'
      )
    );
  }

  return new Promise((resolve, reject) => {
    const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`;
    const xhr = new XMLHttpRequest();
    const formData = new FormData();

    formData.append('file', file);
    formData.append('upload_preset', uploadPreset);

    const handleAbort = () => {
      xhr.abort();
      reject(new Error('Upload canceled.'));
    };

    if (signal) {
      if (signal.aborted) {
        reject(new Error('Upload canceled.'));
        return;
      }
      signal.addEventListener('abort', handleAbort, { once: true });
    }

    const cleanup = () => {
      if (signal) {
        signal.removeEventListener('abort', handleAbort);
      }
    };

    xhr.open('POST', endpoint, true);
    xhr.timeout = 120000; // 2 minutes per file

    xhr.upload.onprogress = (event: ProgressEvent) => {
      if (event.lengthComputable && event.total > 0) {
        const progress = Math.min(99, Math.round((event.loaded / event.total) * 100));
        onProgress?.({
          progress,
          loadedBytes: event.loaded,
          totalBytes: event.total,
        });
      }
    };

    xhr.onload = () => {
      cleanup();
      let parsed: Record<string, unknown> | null = null;
      try {
        parsed = JSON.parse(xhr.responseText) as Record<string, unknown>;
      } catch {
        parsed = null;
      }

      if (xhr.status >= 200 && xhr.status < 300 && parsed) {
        const secureUrl = typeof parsed.secure_url === 'string' ? parsed.secure_url : '';
        if (!secureUrl.startsWith('https://')) {
          reject(new Error('Cloudinary response did not include a valid HTTPS URL.'));
          return;
        }

        onProgress?.({
          progress: 100,
          loadedBytes: file.size,
          totalBytes: file.size,
        });

        resolve({
          asset_id: String(parsed.asset_id ?? ''),
          public_id: String(parsed.public_id ?? ''),
          format: String(parsed.format ?? '').toUpperCase(),
          width: Number(parsed.width ?? 0),
          height: Number(parsed.height ?? 0),
          bytes: Number(parsed.bytes ?? file.size),
          original_filename: String(parsed.original_filename ?? file.name),
          secure_url: secureUrl,
          created_at: String(parsed.created_at ?? new Date().toISOString()),
        });
        return;
      }

      const apiError =
        parsed &&
        typeof parsed.error === 'object' &&
        parsed.error !== null &&
        typeof (parsed.error as { message?: unknown }).message === 'string'
          ? (parsed.error as { message: string }).message
          : `Upload failed with status ${xhr.status}`;

      reject(new Error(apiError));
    };

    xhr.onerror = () => {
      cleanup();
      reject(new Error('Network error while uploading to Cloudinary. Check your connection and try again.'));
    };

    xhr.ontimeout = () => {
      cleanup();
      reject(new Error('Upload timed out. Please retry with a stable connection.'));
    };

    xhr.send(formData);
  });
}
