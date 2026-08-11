import Link from "next/link";
import { VTSE } from "@/lib/constants";

/**
 * Custom 404 page — SEO-friendly with navigation options.
 * Prevents Google from indexing broken/empty 404 pages.
 */
export default function NotFound() {
  return (
    <main className="min-h-screen flex flex-col bg-background">
      <div className="flex-1 flex items-center justify-center px-4 py-20">
        <div className="text-center max-w-md">
          <div className="w-24 h-24 mx-auto mb-6 rounded-full bg-teal-50 flex items-center justify-center">
            <span className="text-4xl font-bold text-teal-600">404</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mb-3">
            Page Not Found
          </h1>
          <p className="text-sm text-slate-500 mb-8">
            The page you&apos;re looking for doesn&apos;t exist or has been moved.
            Browse our commercial kitchen equipment catalog or contact us for help.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center mb-8">
            <Link
              href="/"
              className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-lg bg-teal-600 text-white text-sm font-medium hover:bg-teal-700 transition-colors"
            >
              Go Home
            </Link>
            <Link
              href="/machines"
              className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-lg border border-slate-200 text-slate-700 text-sm font-medium hover:bg-slate-50 transition-colors"
            >
              Browse All Machines
            </Link>
            <a
              href={VTSE.whatsapp}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-lg border border-slate-200 text-slate-700 text-sm font-medium hover:bg-slate-50 transition-colors"
            >
              WhatsApp Us
            </a>
          </div>
          <div className="text-xs text-slate-400 space-y-1">
            <p>📞 {VTSE.phone}</p>
            <p>📧 {VTSE.email}</p>
            <p>📍 {VTSE.address}</p>
          </div>
        </div>
      </div>
    </main>
  );
}
