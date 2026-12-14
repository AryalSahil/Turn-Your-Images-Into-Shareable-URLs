export const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

const ALLOWED_MIME_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
  'image/gif',
]);

const ALLOWED_EXTENSIONS = new Set(['png', 'jpg', 'jpeg', 'webp', 'gif']);

export function getFileFingerprint(file: File): string {
  return `${file.name}::${file.size}::${file.lastModified}`;
}

export function extractFormatFromFile(file: File): string {
  const ext = file.name.split('.').pop()?.toLowerCase();
  if (ext && ALLOWED_EXTENSIONS.has(ext)) {
    return ext === 'jpeg' ? 'JPG' : ext.toUpperCase();
  }
  const mimePart = file.type.split('/')[1]?.toLowerCase();
  if (mimePart) {
    return mimePart === 'jpeg' ? 'JPG' : mimePart.toUpperCase();
  }
  return 'IMAGE';
}

export function validateImageFile(file: File): {
  valid: boolean;
  reason?: string;
  format?: string;
} {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  const hasValidMime = ALLOWED_MIME_TYPES.has(file.type.toLowerCase());
  const hasValidExt = ALLOWED_EXTENSIONS.has(ext);

  if (!hasValidMime && !hasValidExt) {
    return {
      valid: false,
      reason: 'Unsupported format. Allowed: PNG, JPG, JPEG, WEBP, GIF.',
    };
  }

  if (file.size === 0) {
    return {
      valid: false,
      reason: 'File is empty (0 bytes).',
    };
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    return {
      valid: false,
      reason: `File exceeds the 10 MB limit (${formatBytes(file.size)}).`,
    };
  }

  return {
    valid: true,
    format: extractFormatFromFile(file),
  };
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / Math.pow(1024, index);
  return `${value >= 10 || index === 0 ? value.toFixed(index === 0 ? 0 : 1) : value.toFixed(2)} ${units[index]}`;
}

export function getLocalImageDimensions(
  objectUrl: string
): Promise<{ width: number; height: number } | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      resolve({ width: img.naturalWidth, height: img.naturalHeight });
    };
    img.onerror = () => resolve(null);
    img.src = objectUrl;
  });
}

export async function copyToClipboard(text: string): Promise<boolean> {
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below
    }
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.left = '-9999px';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function buildHtmlSnippet(url: string): string {
  return `<img src="${url}" alt="Uploaded image" />`;
}

export function buildMarkdownSnippet(url: string): string {
  return `![Uploaded Image](${url})`;
}

export function getCloudinaryAttachmentUrl(secureUrl: string, filename?: string): string {
  const marker = '/upload/';
  if (!secureUrl.includes(marker)) {
    return secureUrl;
  }
  const safeName = filename
    ? filename.replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9_-]/g, '_')
    : '';
  const flag = safeName ? `fl_attachment:${safeName}` : 'fl_attachment';
  return secureUrl.replace(marker, `${marker}${flag}/`);
}

export async function downloadRemoteImage(secureUrl: string, filename: string): Promise<void> {
  try {
    const response = await fetch(secureUrl, { mode: 'cors' });
    if (!response.ok) {
      throw new Error('Failed to fetch image for download');
    }
    const blob = await response.blob();
    const blobUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = filename || 'image';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
  } catch {
    const attachmentUrl = getCloudinaryAttachmentUrl(secureUrl, filename);
    const link = document.createElement('a');
    link.href = attachmentUrl;
    link.download = filename || 'image';
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
}
