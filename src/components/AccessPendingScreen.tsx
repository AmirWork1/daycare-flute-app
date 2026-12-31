import { useState } from 'react';
import type { User } from 'firebase/auth';
import { Check, Copy, Lock, LogOut, RefreshCw } from 'lucide-react';

interface AccessPendingScreenProps {
  user: User;
  errorDetails?: string | null;
  onRetry: () => void;
  onSignOut: () => void;
}

export function AccessPendingScreen({
  user,
  errorDetails,
  onRetry,
  onSignOut,
}: AccessPendingScreenProps) {
  const [copied, setCopied] = useState(false);
  const email = (user.email ?? '').toLowerCase();

  async function handleCopy() {
    if (!email) return;
    try {
      await navigator.clipboard.writeText(email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-5">
      <div className="w-full max-w-sm bg-white rounded-3xl shadow-lg shadow-slate-200/60 border border-slate-100 p-7 space-y-5 text-center">
        <div className="w-16 h-16 mx-auto rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center">
          <Lock className="w-8 h-8" />
        </div>

        <div className="space-y-2">
          <h1 className="text-xl font-extrabold text-slate-900">
            הגישה ממתינה לאישור
          </h1>
          <p className="text-sm text-slate-500 leading-relaxed">
            האפליקציה פתוחה למשתמשים מאושרים בלבד. שלחו את כתובת האימייל שלכם למנהל המערכת כדי שיאשר את הגישה.
          </p>
        </div>

        {email && (
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3.5 flex items-center justify-between gap-2">
            <span dir="ltr" className="text-xs font-mono font-semibold text-slate-800 truncate">
              {email}
            </span>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-100 transition cursor-pointer shrink-0"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <span>הועתק</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>העתק</span>
                </>
              )}
            </button>
          </div>
        )}

        {errorDetails && (
          <div className="rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs p-3 text-right leading-relaxed">
            {errorDetails}
          </div>
        )}

        <div className="flex flex-col gap-2.5 pt-1">
          <button
            type="button"
            onClick={onRetry}
            className="w-full h-11 rounded-2xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-bold flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            <span>אושרתי! בדוק שוב</span>
          </button>

          <button
            type="button"
            onClick={onSignOut}
            className="w-full h-11 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>התנתקות והחלפת חשבון</span>
          </button>
        </div>
      </div>
    </div>
  );
}
