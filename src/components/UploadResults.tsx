import { useState } from 'react';
import {
  Check,
  CheckCircle2,
  Code2,
  Copy,
  Download,
  ExternalLink,
  FileCode2,
  ImageOff,
  Trash2,
} from 'lucide-react';
import { UploadedImage } from '../types/image';
import {
  buildHtmlSnippet,
  buildMarkdownSnippet,
  copyToClipboard,
  downloadRemoteImage,
  formatBytes,
} from '../utils/fileHelpers';

interface UploadResultsProps {
  results: UploadedImage[];
  onRemove: (id: string) => void;
  onNotify: (type: 'success' | 'error' | 'info', title: string, message: string) => void;
}

type CopiedField = 'url' | 'html' | 'markdown' | null;

function ResultImagePreview({ src, alt }: { src: string; alt: string }) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 bg-slate-100 p-4 text-slate-400">
        <ImageOff className="h-6 w-6" aria-hidden="true" />
        <span className="text-xs font-medium text-slate-500">Preview unavailable</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className="h-full w-full object-cover"
    />
  );
}

function ResultCard({
  image,
  onRemove,
  onNotify,
}: {
  image: UploadedImage;
  onRemove: (id: string) => void;
  onNotify: (type: 'success' | 'error' | 'info', title: string, message: string) => void;
}) {
  const [copiedField, setCopiedField] = useState<CopiedField>(null);
  const [isDownloading, setIsDownloading] = useState(false);

  const handleCopy = async (field: Exclude<CopiedField, null>, value: string, label: string) => {
    const ok = await copyToClipboard(value);
    if (ok) {
      setCopiedField(field);
      setTimeout(() => {
        setCopiedField((prev) => (prev === field ? null : prev));
      }, 1800);
      onNotify('success', `${label} copied`, `Copied to clipboard for ${image.filename}.`);
    } else {
      onNotify('error', 'Copy failed', 'Clipboard access was blocked by your browser.');
    }
  };

  const handleDownload = async () => {
    if (isDownloading) return;
    setIsDownloading(true);
    try {
      await downloadRemoteImage(image.secureUrl, image.filename);
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition-shadow hover:shadow-sm">
      <div className="grid grid-cols-1 md:grid-cols-12">
        {/* Image Preview */}
        <div className="relative aspect-[4/3] bg-slate-100 md:col-span-4 md:aspect-auto md:min-h-[210px]">
          <ResultImagePreview src={image.secureUrl} alt={image.filename} />
        </div>

        {/* Details & Actions */}
        <div className="flex flex-col justify-between p-5 md:col-span-8 sm:p-6">
          <div>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <h3 className="truncate text-base font-semibold text-slate-900">
                  {image.filename}
                </h3>
                <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500 tabular-nums">
                  <span>{image.format || 'IMAGE'}</span>
                  <span aria-hidden="true" className="text-slate-300">
                    ·
                  </span>
                  <span>{formatBytes(image.bytes)}</span>
                  {image.width > 0 && image.height > 0 && (
                    <>
                      <span aria-hidden="true" className="text-slate-300">
                        ·
                      </span>
                      <span>
                        {image.width} × {image.height} px
                      </span>
                    </>
                  )}
                  <span aria-hidden="true" className="text-slate-300">
                    ·
                  </span>
                  <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Uploaded</span>
                  </span>
                </div>
              </div>
            </div>

            {/* Public HTTPS URL Box */}
            <div className="mt-4">
              <label
                htmlFor={`result-url-${image.id}`}
                className="mb-1.5 block text-xs font-medium text-slate-600"
              >
                Public HTTPS URL
              </label>
              <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
                <input
                  id={`result-url-${image.id}`}
                  type="text"
                  readOnly
                  value={image.secureUrl}
                  onFocus={(e) => e.currentTarget.select()}
                  className="w-full min-w-0 bg-transparent font-mono text-xs text-slate-800 focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* 6 Working Action Buttons */}
          <div className="mt-5 flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => handleCopy('url', image.secureUrl, 'Public URL')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-indigo-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copiedField === 'url' ? (
                <>
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Copied URL</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Copy URL</span>
                </>
              )}
            </button>

            <a
              href={image.secureUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 whitespace-nowrap shrink-0"
            >
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Open Image</span>
            </a>

            <button
              type="button"
              onClick={handleDownload}
              disabled={isDownloading}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isDownloading ? 'Downloading...' : 'Download Image'}</span>
            </button>

            <button
              type="button"
              onClick={() =>
                handleCopy('html', buildHtmlSnippet(image.secureUrl), 'HTML embed code')
              }
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copiedField === 'html' ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                  <span>Copied HTML</span>
                </>
              ) : (
                <>
                  <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Copy HTML Code</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() =>
                handleCopy('markdown', buildMarkdownSnippet(image.secureUrl), 'Markdown embed code')
              }
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copiedField === 'markdown' ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                  <span>Copied Markdown</span>
                </>
              ) : (
                <>
                  <FileCode2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Copy Markdown</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => onRemove(image.id)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Remove Image</span>
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}

export function UploadResults({ results, onRemove, onNotify }: UploadResultsProps) {
  const [copiedAll, setCopiedAll] = useState(false);

  if (results.length === 0) return null;

  const handleCopyAll = async () => {
    const joined = results.map((item) => item.secureUrl).join('\n');
    const ok = await copyToClipboard(joined);
    if (ok) {
      setCopiedAll(true);
      setTimeout(() => setCopiedAll(false), 1800);
      onNotify(
        'success',
        'All result URLs copied',
        `Copied ${results.length} public ${results.length === 1 ? 'URL' : 'URLs'} to clipboard.`
      );
    } else {
      onNotify('error', 'Copy failed', 'Clipboard access was blocked by your browser.');
    }
  };

  return (
    <section aria-label="Upload results" className="mt-10">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-slate-900">
            Upload Results ({results.length})
          </h2>
          <p className="mt-0.5 text-sm text-slate-600">
            Direct HTTPS links and ready-to-paste embed snippets.
          </p>
        </div>

        {results.length > 1 && (
          <button
            type="button"
            onClick={handleCopyAll}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-xs transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copiedAll ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                <span>Copied All URLs</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Copy All URLs</span>
              </>
            )}
          </button>
        )}
      </div>

      <div className="space-y-4">
        {results.map((image) => (
          <ResultCard key={image.id} image={image} onRemove={onRemove} onNotify={onNotify} />
        ))}
      </div>
    </section>
  );
}
