import { useRef, useState, DragEvent, ChangeEvent } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  FolderOpen,
  ImagePlus,
  Loader2,
  RotateCw,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react';
import { QueuedImage, ValidationRejection } from '../types/image';
import { formatBytes } from '../utils/fileHelpers';

interface UploadZoneProps {
  queue: QueuedImage[];
  rejections: ValidationRejection[];
  isUploading: boolean;
  isConfigured: boolean;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  onFilesSelected: (files: FileList | File[]) => void;
  onRemoveQueued: (id: string) => void;
  onClearQueue: () => void;
  onStartUpload: () => void;
  onRetryItem: (id: string) => void;
  onRetryAllFailed: () => void;
  onDismissRejections: () => void;
}

export function UploadZone({
  queue,
  rejections,
  isUploading,
  isConfigured,
  fileInputRef,
  onFilesSelected,
  onRemoveQueued,
  onClearQueue,
  onStartUpload,
  onRetryItem,
  onRetryAllFailed,
  onDismissRejections,
}: UploadZoneProps) {
  const [isDragging, setIsDragging] = useState(false);
  const dragDepthRef = useRef(0);

  const handleDragEnter = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    dragDepthRef.current += 1;
    if (e.dataTransfer.items && e.dataTransfer.items.length > 0) {
      setIsDragging(true);
    }
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = 'copy';
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
    if (dragDepthRef.current === 0) {
      setIsDragging(false);
    }
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    dragDepthRef.current = 0;
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      onFilesSelected(e.dataTransfer.files);
    }
  };

  const handleFileInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      onFilesSelected(e.target.files);
    }
    e.target.value = '';
  };

  const openFilePicker = () => {
    fileInputRef.current?.click();
  };

  const queuedCount = queue.filter((item) => item.status === 'queued').length;
  const uploadingCount = queue.filter((item) => item.status === 'uploading').length;
  const failedCount = queue.filter((item) => item.status === 'error').length;
  const completedInBatch = queue.filter((item) => item.status === 'success').length;

  const totalBytes = queue.reduce((acc, item) => acc + item.totalBytes, 0);
  const loadedBytes = queue.reduce((acc, item) => {
    if (item.status === 'success') return acc + item.totalBytes;
    if (item.status === 'uploading') return acc + item.loadedBytes;
    return acc;
  }, 0);
  const overallPercent =
    totalBytes > 0 ? Math.min(100, Math.round((loadedBytes / totalBytes) * 100)) : 0;

  return (
    <section id="upload" aria-label="Image upload area" className="scroll-mt-24">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-8">
        {!isConfigured && (
          <div
            role="alert"
            className="mb-6 flex flex-col gap-2 rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-sm text-amber-950 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-start gap-3">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" aria-hidden="true" />
              <div>
                <p className="font-semibold text-amber-950">
                  Cloudinary upload preset is not configured yet
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-amber-900">
                  Add <code className="font-mono font-medium">VITE_CLOUDINARY_CLOUD_NAME</code> and{' '}
                  <code className="font-mono font-medium">VITE_CLOUDINARY_UPLOAD_PRESET</code> to
                  your <code className="font-mono font-medium">.env</code> file to enable live
                  uploads.
                </p>
              </div>
            </div>
            <a
              href="#about"
              className="inline-flex shrink-0 items-center text-xs font-semibold text-amber-900 underline underline-offset-4 hover:text-amber-700 whitespace-nowrap"
            >
              View setup steps
            </a>
          </div>
        )}

        {/* Dropzone */}
        <div
          onDragEnter={handleDragEnter}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`relative flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-12 text-center transition-colors duration-150 sm:py-16 ${
            isDragging
              ? 'border-indigo-600 bg-indigo-50/70'
              : 'border-slate-300 bg-slate-50/60 hover:border-indigo-400 hover:bg-slate-50'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/png,image/jpeg,image/webp,image/gif"
            onChange={handleFileInputChange}
            className="sr-only"
            aria-label="Select images to upload"
          />

          <div
            className={`mb-4 flex h-14 w-14 items-center justify-center rounded-xl border transition-colors ${
              isDragging
                ? 'border-indigo-200 bg-indigo-600 text-white'
                : 'border-slate-200 bg-white text-indigo-600 shadow-xs'
            }`}
          >
            <UploadCloud className="h-7 w-7" aria-hidden="true" />
          </div>

          <h2 className="text-lg font-semibold text-slate-900 sm:text-xl">
            {isDragging ? 'Drop your images here' : 'Drag and drop images here'}
          </h2>
          <p className="mt-1.5 max-w-md text-sm text-slate-600">
            Select one or multiple images from your device to upload directly to Cloudinary CDN.
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={openFilePicker}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-indigo-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FolderOpen className="h-4 w-4" aria-hidden="true" />
              <span>Browse Files</span>
            </button>
          </div>

          <p className="mt-5 text-xs text-slate-500">
            PNG, JPG, JPEG, WEBP, GIF
            <span aria-hidden="true" className="mx-2 text-slate-300">
              ·
            </span>
            Up to 10 MB per image
            <span aria-hidden="true" className="mx-2 text-slate-300">
              ·
            </span>
            Multiple files supported
          </p>
        </div>

        {/* Validation Rejections */}
        {rejections.length > 0 && (
          <div
            role="alert"
            className="mt-5 rounded-xl border border-rose-200 bg-rose-50/70 p-4 text-sm text-rose-900"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-rose-950">
                    {rejections.length === 1
                      ? '1 file could not be added'
                      : `${rejections.length} files could not be added`}
                  </p>
                  <ul className="mt-1.5 space-y-1 text-xs text-rose-800">
                    {rejections.map((item) => (
                      <li key={item.id}>
                        <span className="font-medium">{item.filename}:</span> {item.reason}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
              <button
                type="button"
                onClick={onDismissRejections}
                aria-label="Dismiss validation errors"
                className="rounded-md p-1 text-rose-500 hover:bg-rose-100 hover:text-rose-700 cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        {/* Selected Files Queue & Progress */}
        {queue.length > 0 && (
          <div className="mt-7 border-t border-slate-200 pt-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  Selected Images ({queue.length})
                </h3>
                <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
                  Total size: {formatBytes(totalBytes)}
                  {isUploading && (
                    <>
                      <span aria-hidden="true" className="mx-2 text-slate-300">
                        ·
                      </span>
                      Uploading {uploadingCount} active ({completedInBatch} of {queue.length} done)
                    </>
                  )}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={openFilePicker}
                  disabled={isUploading}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Add More</span>
                </button>

                {failedCount > 0 && (
                  <button
                    type="button"
                    onClick={onRetryAllFailed}
                    disabled={isUploading || !isConfigured}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-900 transition-colors hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Retry Failed ({failedCount})</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={onClearQueue}
                  disabled={isUploading}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Clear</span>
                </button>

                <button
                  type="button"
                  onClick={onStartUpload}
                  disabled={isUploading || queuedCount === 0 || !isConfigured}
                  className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {isUploading ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      <span>Uploading...</span>
                    </>
                  ) : (
                    <>
                      <UploadCloud className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        Upload {queuedCount > 0 ? `${queuedCount} ` : ''}
                        {queuedCount === 1 ? 'Image' : 'Images'}
                      </span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Overall Batch Progress Bar */}
            {(isUploading || completedInBatch > 0) && (
              <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                <div className="flex items-center justify-between text-xs font-medium text-slate-700">
                  <span className="flex items-center gap-2">
                    {isUploading ? (
                      <>
                        <Loader2
                          className="h-3.5 w-3.5 animate-spin text-indigo-600"
                          aria-hidden="true"
                        />
                        <span>Overall upload progress</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                        <span>Batch upload finished</span>
                      </>
                    )}
                  </span>
                  <span className="font-mono tabular-nums text-slate-900">{overallPercent}%</span>
                </div>
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                  <div
                    className={`h-full transition-all duration-200 ${
                      failedCount > 0 && !isUploading ? 'bg-amber-500' : 'bg-indigo-600'
                    }`}
                    style={{ width: `${overallPercent}%` }}
                  />
                </div>
              </div>
            )}

            {/* Queue Items List */}
            <ul className="mt-4 divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
              {queue.map((item) => (
                <li
                  key={item.id}
                  className="flex flex-col gap-3 p-3.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 items-center gap-3.5">
                    <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
                      <img
                        src={item.previewUrl}
                        alt={item.name}
                        className="h-full w-full object-cover"
                      />
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-slate-900">{item.name}</p>
                      <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 tabular-nums">
                        <span>{item.format}</span>
                        <span aria-hidden="true" className="text-slate-300">
                          ·
                        </span>
                        <span>{formatBytes(item.size)}</span>
                        {item.width && item.height ? (
                          <>
                            <span aria-hidden="true" className="text-slate-300">
                              ·
                            </span>
                            <span>
                              {item.width} × {item.height} px
                            </span>
                          </>
                        ) : null}
                      </div>

                      {item.status === 'uploading' && (
                        <div className="mt-2 flex items-center gap-2.5">
                          <div className="h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-slate-200">
                            <div
                              className="h-full bg-indigo-600 transition-all duration-150"
                              style={{ width: `${item.progress}%` }}
                            />
                          </div>
                          <span className="font-mono text-xs tabular-nums text-indigo-700">
                            {item.progress}%
                          </span>
                        </div>
                      )}

                      {item.status === 'error' && (
                        <p className="mt-1 flex items-center gap-1.5 text-xs text-rose-600">
                          <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>{item.error || 'Upload failed'}</span>
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2 shrink-0">
                    {item.status === 'queued' && (
                      <span className="text-xs font-medium text-slate-500">Ready</span>
                    )}
                    {item.status === 'uploading' && (
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-600">
                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                        <span>Uploading</span>
                      </span>
                    )}
                    {item.status === 'success' && (
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Uploaded</span>
                      </span>
                    )}
                    {item.status === 'error' && (
                      <button
                        type="button"
                        onClick={() => onRetryItem(item.id)}
                        disabled={isUploading || !isConfigured}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-indigo-600 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                      >
                        <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Retry</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => onRemoveQueued(item.id)}
                      disabled={item.status === 'uploading'}
                      aria-label={`Remove ${item.name} from queue`}
                      className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
