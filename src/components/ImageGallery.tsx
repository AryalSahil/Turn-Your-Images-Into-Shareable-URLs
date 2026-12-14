import { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  ImageOff,
  Images,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { UploadedImage } from '../types/image';
import { copyToClipboard, downloadRemoteImage, formatBytes } from '../utils/fileHelpers';

interface ImageGalleryProps {
  images: UploadedImage[];
  onRemoveImage: (id: string) => void;
  onClearGallery: () => void;
  onBrowseClick: () => void;
  onNotify: (type: 'success' | 'error' | 'info', title: string, message: string) => void;
}

function GalleryThumbnail({ src, alt }: { src: string; alt: string }) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 bg-slate-100 p-4 text-slate-400">
        <ImageOff className="h-6 w-6" aria-hidden="true" />
        <span className="text-xs font-medium text-slate-500">Image unavailable</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
    />
  );
}

function GalleryCard({
  image,
  onRemove,
  onNotify,
}: {
  image: UploadedImage;
  onRemove: (id: string) => void;
  onNotify: (type: 'success' | 'error' | 'info', title: string, message: string) => void;
}) {
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const handleCopy = async () => {
    const ok = await copyToClipboard(image.secureUrl);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
      onNotify('success', 'URL copied', `Copied link for ${image.filename}.`);
    } else {
      onNotify('error', 'Copy failed', 'Clipboard access was blocked by your browser.');
    }
  };

  const handleDownload = async () => {
    if (downloading) return;
    setDownloading(true);
    try {
      await downloadRemoteImage(image.secureUrl, image.filename);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition-shadow hover:shadow-md">
      <div className="relative aspect-[4/3] overflow-hidden bg-slate-100">
        <GalleryThumbnail src={image.secureUrl} alt={image.filename} />
      </div>

      <div className="flex flex-1 flex-col justify-between p-4">
        <div>
          <div className="flex items-start justify-between gap-2">
            <h3 className="truncate text-sm font-semibold text-slate-900" title={image.filename}>
              {image.filename}
            </h3>
            <button
              type="button"
              onClick={() => onRemove(image.id)}
              aria-label={`Remove ${image.filename} from gallery`}
              className="shrink-0 rounded-md p-1 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {image.format || 'IMAGE'}
            <span aria-hidden="true" className="mx-1.5 text-slate-300">
              ·
            </span>
            {formatBytes(image.bytes)}
            {image.width > 0 && image.height > 0 && (
              <>
                <span aria-hidden="true" className="mx-1.5 text-slate-300">
                  ·
                </span>
                {image.width}×{image.height}
              </>
            )}
          </p>

          <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5">
            <p
              className="truncate font-mono text-[11px] text-slate-700"
              title={image.secureUrl}
            >
              {image.secureUrl}
            </p>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-2.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-indigo-700 whitespace-nowrap cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Copy</span>
              </>
            )}
          </button>

          <a
            href={image.secureUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 whitespace-nowrap"
          >
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Open</span>
          </a>

          <button
            type="button"
            onClick={handleDownload}
            disabled={downloading}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 disabled:opacity-60 whitespace-nowrap cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{downloading ? 'Saving' : 'Download'}</span>
          </button>
        </div>
      </div>
    </article>
  );
}

export function ImageGallery({
  images,
  onRemoveImage,
  onClearGallery,
  onBrowseClick,
  onNotify,
}: ImageGalleryProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedAll, setCopiedAll] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  const filteredImages = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return images;
    return images.filter(
      (img) =>
        img.filename.toLowerCase().includes(q) ||
        img.format.toLowerCase().includes(q) ||
        img.secureUrl.toLowerCase().includes(q)
    );
  }, [images, searchQuery]);

  const handleCopyAll = async () => {
    if (filteredImages.length === 0) return;
    const urls = filteredImages.map((img) => img.secureUrl).join('\n');
    const ok = await copyToClipboard(urls);
    if (ok) {
      setCopiedAll(true);
      setTimeout(() => setCopiedAll(false), 1800);
      onNotify(
        'success',
        'Gallery URLs copied',
        `Copied ${filteredImages.length} ${filteredImages.length === 1 ? 'URL' : 'URLs'} to clipboard.`
      );
    } else {
      onNotify('error', 'Copy failed', 'Clipboard access was blocked by your browser.');
    }
  };

  return (
    <section id="gallery" aria-label="Uploaded image gallery" className="mt-14 scroll-mt-24">
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            Uploaded Image Gallery
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Saved locally in your browser so your Cloudinary links stay accessible after refresh.
          </p>
        </div>

        {images.length > 0 && (
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter by filename or format..."
                aria-label="Filter uploaded images"
                className="w-52 rounded-lg border border-slate-200 bg-white py-2 pl-8 pr-3 text-xs text-slate-800 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 sm:w-60"
              />
            </div>

            <button
              type="button"
              onClick={handleCopyAll}
              disabled={filteredImages.length === 0}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copiedAll ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                  <span>Copied All ({filteredImages.length})</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Copy All URLs ({filteredImages.length})</span>
                </>
              )}
            </button>

            {confirmClear ? (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    onClearGallery();
                    setConfirmClear(false);
                  }}
                  className="rounded-lg bg-rose-600 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-rose-700 whitespace-nowrap cursor-pointer"
                >
                  Confirm Clear
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 whitespace-nowrap cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Clear Gallery</span>
              </button>
            )}
          </div>
        )}
      </div>

      {images.length === 0 ? (
        <div className="mt-6 flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white px-6 py-14 text-center shadow-xs">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-400">
            <Images className="h-6 w-6" aria-hidden="true" />
          </div>
          <h3 className="text-base font-semibold text-slate-900">No uploaded images yet</h3>
          <p className="mt-1 max-w-md text-sm text-slate-500">
            Upload your first image above to generate a public HTTPS URL and manage your hosted
            assets here.
          </p>
          <button
            type="button"
            onClick={onBrowseClick}
            className="mt-5 inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 shadow-xs transition-colors hover:bg-slate-50 cursor-pointer"
          >
            <Upload className="h-3.5 w-3.5 text-indigo-600" aria-hidden="true" />
            <span>Select Images to Upload</span>
          </button>
        </div>
      ) : filteredImages.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center">
          <p className="text-sm font-medium text-slate-800">
            No images match &ldquo;{searchQuery}&rdquo;
          </p>
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            className="mt-3 text-xs font-semibold text-indigo-600 hover:text-indigo-700 cursor-pointer"
          >
            Reset search filter
          </button>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredImages.map((image) => (
            <GalleryCard
              key={image.id}
              image={image}
              onRemove={onRemoveImage}
              onNotify={onNotify}
            />
          ))}
        </div>
      )}
    </section>
  );
}
