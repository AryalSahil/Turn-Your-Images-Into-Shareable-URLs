import { useState } from 'react';
import { Check, Copy, Globe, ShieldCheck, Zap } from 'lucide-react';
import { copyToClipboard } from '../utils/fileHelpers';

const ENV_TEMPLATE = `VITE_CLOUDINARY_CLOUD_NAME=your_cloud_name
VITE_CLOUDINARY_UPLOAD_PRESET=your_unsigned_preset`;

export function AboutSection() {
  const [copiedEnv, setCopiedEnv] = useState(false);

  const handleCopyEnv = async () => {
    const ok = await copyToClipboard(ENV_TEMPLATE);
    if (ok) {
      setCopiedEnv(true);
      setTimeout(() => setCopiedEnv(false), 1800);
    }
  };

  return (
    <section id="about" aria-label="About ImageURL and Cloudinary setup" className="mt-16 scroll-mt-24">
      <div className="border-t border-slate-200 pt-12">
        <div className="max-w-2xl">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            How ImageURL Works
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            ImageURL connects directly to Cloudinary&apos;s global image delivery network so every
            uploaded file receives an immediate, publicly accessible HTTPS link without requiring
            account sign-in to view.
          </p>
        </div>

        {/* 3 Core Pillars */}
        <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
              <Zap className="h-5 w-5" aria-hidden="true" />
            </div>
            <h3 className="text-base font-semibold text-slate-900">Instant Direct Links</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
              Upload one or multiple PNG, JPG, WEBP, or GIF files up to 10 MB each with real-time
              progress tracking and ready-to-use HTML and Markdown snippets.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
              <Globe className="h-5 w-5" aria-hidden="true" />
            </div>
            <h3 className="text-base font-semibold text-slate-900">Public CDN Delivery</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
              Every URL returned is a real Cloudinary HTTPS endpoint that opens reliably in any
              browser, incognito window, website, or documentation page.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </div>
            <h3 className="text-base font-semibold text-slate-900">Client-Safe Preset</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
              Uses a Cloudinary unsigned upload preset with strict format and size limits so your
              Cloudinary API secret never touches frontend code.
            </p>
          </div>
        </div>

        {/* Cloudinary Setup Guide */}
        <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
            <div className="max-w-2xl">
              <h3 className="text-lg font-semibold text-slate-900">
                Cloudinary &amp; Vercel Environment Setup
              </h3>
              <p className="mt-1 text-sm text-slate-600">
                Configure an unsigned upload preset in your Cloudinary dashboard to start hosting
                real images.
              </p>

              <ol className="mt-5 space-y-3 text-sm text-slate-700">
                <li className="flex gap-3">
                  <span className="font-mono text-xs font-semibold text-indigo-600 pt-0.5 tabular-nums">
                    01.
                  </span>
                  <span>
                    Create a free Cloudinary account and copy your <strong>Cloud Name</strong> from
                    the Programmable Media dashboard.
                  </span>
                </li>
                <li className="flex gap-3">
                  <span className="font-mono text-xs font-semibold text-indigo-600 pt-0.5 tabular-nums">
                    02.
                  </span>
                  <span>
                    Open <strong>Settings → Upload → Upload presets → Add upload preset</strong>,
                    and set <strong>Signing Mode</strong> to <strong>Unsigned</strong>.
                  </span>
                </li>
                <li className="flex gap-3">
                  <span className="font-mono text-xs font-semibold text-indigo-600 pt-0.5 tabular-nums">
                    03.
                  </span>
                  <span>
                    Under preset restrictions, set Allowed formats to{' '}
                    <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-slate-800">
                      png, jpg, jpeg, webp, gif
                    </code>{' '}
                    and Max file size to{' '}
                    <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-slate-800">
                      10485760
                    </code>{' '}
                    (10 MB), then save the preset name.
                  </span>
                </li>
                <li className="flex gap-3">
                  <span className="font-mono text-xs font-semibold text-indigo-600 pt-0.5 tabular-nums">
                    04.
                  </span>
                  <span>
                    Add the two environment variables to your local{' '}
                    <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-slate-800">
                      .env
                    </code>{' '}
                    file and your Vercel project Environment Variables, then redeploy.
                  </span>
                </li>
              </ol>
            </div>

            <div className="w-full shrink-0 lg:w-96">
              <div className="rounded-xl border border-slate-200 bg-slate-900 p-4 text-slate-100">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
                  <span className="font-mono text-xs text-slate-400">.env.example</span>
                  <button
                    type="button"
                    onClick={handleCopyEnv}
                    className="inline-flex items-center gap-1.5 rounded-md bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-700 cursor-pointer"
                  >
                    {copiedEnv ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
                <pre className="mt-3 overflow-x-auto font-mono text-xs leading-relaxed text-indigo-200">
                  {ENV_TEMPLATE}
                </pre>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
