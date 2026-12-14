import { useCallback, useEffect, useRef, useState } from 'react';
import { SpeedInsights } from '@vercel/speed-insights/react';
import { Header } from './components/Header';
import { UploadZone } from './components/UploadZone';
import { UploadResults } from './components/UploadResults';
import { ImageGallery } from './components/ImageGallery';
import { AboutSection } from './components/AboutSection';
import { NotificationStack } from './components/NotificationStack';
import {
  isCloudinaryConfigured,
  uploadImageToCloudinary,
} from './services/cloudinary';
import {
  QueuedImage,
  ToastNotification,
  UploadedImage,
  ValidationRejection,
} from './types/image';
import {
  getFileFingerprint,
  getLocalImageDimensions,
  validateImageFile,
} from './utils/fileHelpers';

const GALLERY_STORAGE_KEY = 'imageurl_uploaded_gallery_v1';

function loadSavedGallery(): UploadedImage[] {
  try {
    const raw = localStorage.getItem(GALLERY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is UploadedImage =>
        typeof item === 'object' &&
        item !== null &&
        typeof (item as UploadedImage).id === 'string' &&
        typeof (item as UploadedImage).secureUrl === 'string' &&
        (item as UploadedImage).secureUrl.startsWith('https://')
    );
  } catch {
    return [];
  }
}

export default function App() {
  const [queue, setQueue] = useState<QueuedImage[]>([]);
  const [rejections, setRejections] = useState<ValidationRejection[]>([]);
  const [recentResults, setRecentResults] = useState<UploadedImage[]>([]);
  const [gallery, setGallery] = useState<UploadedImage[]>(() => loadSavedGallery());
  const [isUploading, setIsUploading] = useState(false);
  const [notifications, setNotifications] = useState<ToastNotification[]>([]);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const uploadLockRef = useRef(false);
  const queueRef = useRef<QueuedImage[]>([]);
  queueRef.current = queue;

  const configured = isCloudinaryConfigured();

  // Persist uploaded gallery to localStorage for refresh safety
  useEffect(() => {
    try {
      localStorage.setItem(GALLERY_STORAGE_KEY, JSON.stringify(gallery));
    } catch {
      // Ignore storage quota errors cleanly
    }
  }, [gallery]);

  // Revoke any remaining object URLs on unmount
  useEffect(() => {
    return () => {
      for (const item of queueRef.current) {
        URL.revokeObjectURL(item.previewUrl);
      }
    };
  }, []);

  const notify = useCallback(
    (type: 'success' | 'error' | 'info', title: string, message: string) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      setNotifications((prev) => [...prev.slice(-3), { id, type, title, message }]);
      setTimeout(() => {
        setNotifications((prev) => prev.filter((n) => n.id !== id));
      }, 4500);
    },
    []
  );

  const dismissNotification = useCallback((id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  }, []);

  const handleQuickUploadClick = () => {
    const uploadSection = document.getElementById('upload');
    uploadSection?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    fileInputRef.current?.click();
  };

  const handleFilesSelected = useCallback(
    (fileList: FileList | File[]) => {
      const incoming = Array.from(fileList);
      if (incoming.length === 0) return;

      const existingFingerprints = new Set(queueRef.current.map((q) => q.fingerprint));
      const nextRejections: ValidationRejection[] = [];
      const accepted: QueuedImage[] = [];
      let skippedDuplicates = 0;

      for (const file of incoming) {
        const validation = validateImageFile(file);
        if (!validation.valid) {
          nextRejections.push({
            id: `${file.name}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            filename: file.name,
            reason: validation.reason ?? 'Invalid file.',
          });
          continue;
        }

        const fingerprint = getFileFingerprint(file);
        if (existingFingerprints.has(fingerprint)) {
          skippedDuplicates += 1;
          continue;
        }
        existingFingerprints.add(fingerprint);

        const id = `q-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
        const previewUrl = URL.createObjectURL(file);

        accepted.push({
          id,
          file,
          fingerprint,
          previewUrl,
          name: file.name,
          format: validation.format ?? 'IMAGE',
          size: file.size,
          status: 'queued',
          progress: 0,
          loadedBytes: 0,
          totalBytes: file.size,
        });
      }

      if (nextRejections.length > 0) {
        setRejections(nextRejections);
      } else {
        setRejections([]);
      }

      if (skippedDuplicates > 0) {
        notify(
          'info',
          'Duplicate file skipped',
          `${skippedDuplicates} ${skippedDuplicates === 1 ? 'file is' : 'files are'} already in the upload queue.`
        );
      }

      if (accepted.length > 0) {
        setQueue((prev) => [...prev, ...accepted]);

        // Load natural image dimensions asynchronously for preview metadata
        accepted.forEach((queuedItem) => {
          void getLocalImageDimensions(queuedItem.previewUrl).then((dims) => {
            if (!dims) return;
            setQueue((prev) =>
              prev.map((entry) =>
                entry.id === queuedItem.id
                  ? { ...entry, width: dims.width, height: dims.height }
                  : entry
              )
            );
          });
        });
      }
    },
    [notify]
  );

  const handleRemoveQueued = useCallback((id: string) => {
    setQueue((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target && target.status !== 'uploading') {
        URL.revokeObjectURL(target.previewUrl);
        return prev.filter((item) => item.id !== id);
      }
      return prev;
    });
  }, []);

  const handleClearQueue = useCallback(() => {
    if (uploadLockRef.current) return;
    setQueue((prev) => {
      for (const item of prev) {
        URL.revokeObjectURL(item.previewUrl);
      }
      return [];
    });
    setRejections([]);
  }, []);

  const uploadSingleItem = useCallback(async (item: QueuedImage): Promise<boolean> => {
    setQueue((prev) =>
      prev.map((q) =>
        q.id === item.id
          ? { ...q, status: 'uploading', progress: 0, loadedBytes: 0, error: undefined }
          : q
      )
    );

    try {
      const response = await uploadImageToCloudinary({
        file: item.file,
        onProgress: ({ progress, loadedBytes, totalBytes }) => {
          setQueue((prev) =>
            prev.map((q) =>
              q.id === item.id
                ? { ...q, progress, loadedBytes, totalBytes }
                : q
            )
          );
        },
      });

      const uploadedRecord: UploadedImage = {
        id: `img-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
        publicId: response.public_id,
        filename: item.name,
        format: response.format || item.format,
        bytes: response.bytes || item.size,
        width: response.width || item.width || 0,
        height: response.height || item.height || 0,
        secureUrl: response.secure_url,
        uploadedAt: response.created_at || new Date().toISOString(),
        fingerprint: item.fingerprint,
      };

      setQueue((prev) =>
        prev.map((q) =>
          q.id === item.id
            ? {
                ...q,
                status: 'success',
                progress: 100,
                loadedBytes: q.totalBytes,
              }
            : q
        )
      );

      setRecentResults((prev) => [uploadedRecord, ...prev]);
      setGallery((prev) => [uploadedRecord, ...prev]);

      return true;
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unexpected error during Cloudinary upload.';
      setQueue((prev) =>
        prev.map((q) =>
          q.id === item.id
            ? { ...q, status: 'error', error: message }
            : q
        )
      );
      return false;
    }
  }, []);

  const runBatchUpload = useCallback(
    async (itemsToUpload: QueuedImage[]) => {
      if (uploadLockRef.current || itemsToUpload.length === 0) return;
      uploadLockRef.current = true;
      setIsUploading(true);

      let successCount = 0;
      let failCount = 0;

      // Upload with bounded concurrency of 3 for fast yet reliable progress updates
      const concurrency = 3;
      let cursor = 0;

      const worker = async () => {
        while (cursor < itemsToUpload.length) {
          const currentIndex = cursor;
          cursor += 1;
          const ok = await uploadSingleItem(itemsToUpload[currentIndex]);
          if (ok) {
            successCount += 1;
          } else {
            failCount += 1;
          }
        }
      };

      await Promise.all(
        Array.from({ length: Math.min(concurrency, itemsToUpload.length) }, () => worker())
      );

      uploadLockRef.current = false;
      setIsUploading(false);

      if (successCount > 0 && failCount === 0) {
        notify(
          'success',
          'Upload complete',
          `${successCount} ${successCount === 1 ? 'image' : 'images'} uploaded to Cloudinary.`
        );
      } else if (successCount > 0 && failCount > 0) {
        notify(
          'info',
          'Upload partially completed',
          `${successCount} uploaded, ${failCount} failed. You can retry the failed items.`
        );
      } else if (failCount > 0) {
        notify(
          'error',
          'Upload failed',
          `${failCount} ${failCount === 1 ? 'image' : 'images'} failed to upload. Check the error message and retry.`
        );
      }
    },
    [notify, uploadSingleItem]
  );

  const handleStartUpload = useCallback(() => {
    const queuedItems = queueRef.current.filter((item) => item.status === 'queued');
    void runBatchUpload(queuedItems);
  }, [runBatchUpload]);

  const handleRetryItem = useCallback(
    (id: string) => {
      const target = queueRef.current.find((item) => item.id === id && item.status === 'error');
      if (!target) return;
      void runBatchUpload([target]);
    },
    [runBatchUpload]
  );

  const handleRetryAllFailed = useCallback(() => {
    const failedItems = queueRef.current.filter((item) => item.status === 'error');
    void runBatchUpload(failedItems);
  }, [runBatchUpload]);

  const handleRemoveUploadedImage = useCallback(
    (id: string) => {
      setRecentResults((prev) => prev.filter((img) => img.id !== id));
      setGallery((prev) => prev.filter((img) => img.id !== id));
      notify('info', 'Image removed', 'Removed from your local session list.');
    },
    [notify]
  );

  const handleClearGallery = useCallback(() => {
    setGallery([]);
    setRecentResults([]);
    notify('info', 'Gallery cleared', 'Cleared all saved links from local browser storage.');
  }, [notify]);

  return (
    <div id="home" className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      <Header onQuickUploadClick={handleQuickUploadClick} />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-20 pt-10 sm:px-6 sm:pt-14 lg:px-8">
        {/* Hero Section */}
        <section aria-label="Hero" className="mx-auto max-w-3xl text-center">
          <h1 className="text-balance text-3xl font-bold tracking-tight text-slate-900 sm:text-5xl">
            Turn Your Images Into Shareable URLs
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
            Upload any image and instantly generate a direct public link. Fast, simple and
            reliable.
          </p>
        </section>

        {/* Primary Upload Workspace */}
        <div className="mt-9">
          <UploadZone
            queue={queue}
            rejections={rejections}
            isUploading={isUploading}
            isConfigured={configured}
            fileInputRef={fileInputRef}
            onFilesSelected={handleFilesSelected}
            onRemoveQueued={handleRemoveQueued}
            onClearQueue={handleClearQueue}
            onStartUpload={handleStartUpload}
            onRetryItem={handleRetryItem}
            onRetryAllFailed={handleRetryAllFailed}
            onDismissRejections={() => setRejections([])}
          />
        </div>

        {/* Detailed Upload Results */}
        <UploadResults
          results={recentResults}
          onRemove={handleRemoveUploadedImage}
          onNotify={notify}
        />

        {/* Responsive Gallery */}
        <ImageGallery
          images={gallery}
          onRemoveImage={handleRemoveUploadedImage}
          onClearGallery={handleClearGallery}
          onBrowseClick={handleQuickUploadClick}
          onNotify={notify}
        />

        {/* About & Cloudinary Setup */}
        <AboutSection />
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-6 text-xs text-slate-500 sm:flex-row sm:px-6 lg:px-8">
          <p>© {new Date().getFullYear()} ImageURL. Direct image hosting powered by Cloudinary.</p>
          <div className="flex items-center gap-6">
            <a href="#home" className="hover:text-slate-900 transition-colors">
              Home
            </a>
            <a href="#upload" className="hover:text-slate-900 transition-colors">
              Upload
            </a>
            <a href="#gallery" className="hover:text-slate-900 transition-colors">
              Gallery
            </a>
            <a href="#about" className="hover:text-slate-900 transition-colors">
              About
            </a>
          </div>
        </div>
      </footer>

      <NotificationStack notifications={notifications} onDismiss={dismissNotification} />
      <SpeedInsights />
    </div>
  );
}
