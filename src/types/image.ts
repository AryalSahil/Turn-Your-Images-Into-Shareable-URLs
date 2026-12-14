export type UploadStatus = 'queued' | 'uploading' | 'success' | 'error';

export interface QueuedImage {
  id: string;
  file: File;
  fingerprint: string;
  previewUrl: string;
  name: string;
  format: string;
  size: number;
  width?: number;
  height?: number;
  status: UploadStatus;
  progress: number;
  loadedBytes: number;
  totalBytes: number;
  error?: string;
}

export interface UploadedImage {
  id: string;
  publicId: string;
  filename: string;
  format: string;
  bytes: number;
  width: number;
  height: number;
  secureUrl: string;
  uploadedAt: string;
  fingerprint?: string;
}

export interface ValidationRejection {
  id: string;
  filename: string;
  reason: string;
}

export interface ToastNotification {
  id: string;
  type: 'success' | 'error' | 'info';
  title: string;
  message: string;
}
