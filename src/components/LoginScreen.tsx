import { useState } from 'react';
import { Baby, Music, ShieldCheck, Loader2 } from 'lucide-react';
import { signInWithGoogle, signInWithGoogleRedirect } from '../firebase/auth';

interface LoginError {
  message: string;
  code?: string;
}

function mapFirebaseAuthError(err: unknown): LoginError {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code)
      : undefined;

  switch (code) {
    case 'auth/popup-closed-by-user':
      return { message: 'חלון ההתחברות נסגר לפני השלמת הכניסה. נסו שוב.', code };
    case 'auth/popup-blocked':
      return {
        message: 'הדפדפן חסם את החלון הקופץ. לחצו על "התחברות חלופית (Redirect)" למטה.',
        code,
      };
    case 'auth/unauthorized-domain':
      return {
        message:
          'דומיין האתר אינו מאושר ב-Firebase Authentication. הוסיפו אותו תחת Settings → Authorized domains.',
        code,
      };
    case 'auth/operation-not-allowed':
      return {
        message:
          'התחברות עם Google עדיין לא הופעלה ב-Firebase Console (Authentication → Sign-in method → Google).',
        code,
      };
    case 'auth/invalid-api-key':
    case 'auth/configuration-not-found':
      return {
        message:
          'מפתחות ה-Firebase ב-Netlify או ב-.env אינם תקינים. בדקו את משתני VITE_FIREBASE_* ובצעו Deploy מחדש.',
        code,
      };
    case 'auth/network-request-failed':
      return { message: 'שגיאת תקשורת. בדקו את החיבור לאינטרנט ונסו שוב.', code };
    default:
      return {
        message: 'אירעה שגיאה בהתחברות עם Google. בדקו את ההגדרות ב-Firebase ונסו שוב.',
        code,
      };
  }
}

export function LoginScreen() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<LoginError | null>(null);

  async function handleGoogleLogin() {
    setLoading(true);
    setError(null);
    try {
      await signInWithGoogle();
    } catch (err: unknown) {
      setError(mapFirebaseAuthError(err));
      console.error('Google sign-in error:', err);
    } finally {
      setLoading(false);
    }
  }

  async function handleRedirectLogin() {
    setLoading(true);
    setError(null);
    try {
      await signInWithGoogleRedirect();
    } catch (err: unknown) {
      setError(mapFirebaseAuthError(err));
      console.error('Google redirect sign-in error:', err);
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-teal-50/70 via-slate-50 to-white flex flex-col items-center justify-center p-5">
      <div className="w-full max-w-sm bg-white rounded-3xl shadow-lg shadow-slate-200/60 border border-slate-100 p-7 space-y-6">
        {/* Logo & Brand */}
        <div className="flex flex-col items-center text-center space-y-4">
          <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-teal-600 to-teal-700 shadow-md shadow-teal-600/25 flex items-center justify-center relative">
            <Baby className="w-8 h-8 text-amber-200 translate-x-1.5 translate-y-1" />
            <Music className="w-7 h-7 text-white -translate-x-1.5 -translate-y-1.5" />
          </div>

          <div className="space-y-1.5">
            <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
              תינוקייה וחליל צד
            </h1>
            <p className="text-sm text-slate-500 leading-relaxed">
              ניהול לקוחות, רישום נוכחות ושיעורים יומי וסיכום חודשי מסודר – הכל במקום אחד.
            </p>
          </div>
        </div>

        {/* Highlights */}
        <div className="grid grid-cols-2 gap-2.5 text-xs">
          <div className="bg-teal-50/80 border border-teal-100 rounded-2xl p-3 flex flex-col items-center text-center gap-1.5">
            <Baby className="w-5 h-5 text-teal-700" />
            <span className="font-semibold text-teal-900">רישום תינוקייה</span>
            <span className="text-teal-700/80">לפי יום ותעריף אישי</span>
          </div>
          <div className="bg-amber-50/80 border border-amber-100 rounded-2xl p-3 flex flex-col items-center text-center gap-1.5">
            <Music className="w-5 h-5 text-amber-700" />
            <span className="font-semibold text-amber-900">שיעורי חליל צד</span>
            <span className="text-amber-700/80">30 או 45 דק׳ + וואטסאפ</span>
          </div>
        </div>

        {error && (
          <div className="rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs p-3.5 space-y-1.5 leading-relaxed">
            <p className="font-medium">{error.message}</p>
            {error.code && (
              <p dir="ltr" className="font-mono text-[11px] text-rose-500 text-left">
                {error.code}
              </p>
            )}
          </div>
        )}

        {/* Google Sign-In Button */}
        <div className="space-y-2.5">
          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={loading}
            className="w-full h-13 rounded-2xl bg-slate-900 hover:bg-slate-800 active:scale-[0.99] disabled:opacity-60 text-white font-semibold text-sm flex items-center justify-center gap-3 transition shadow-sm cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>מתחבר לחשבון...</span>
              </>
            ) : (
              <>
                <span className="bg-white rounded-full p-1 flex items-center justify-center">
                  <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M23.49 12.27c0-.79-.07-1.55-.2-2.27H12v4.3h6.44a5.5 5.5 0 0 1-2.39 3.61v3h3.87c2.26-2.08 3.57-5.15 3.57-8.64z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.71-4.95H1.29v3.1A12 12 0 0 0 12 24z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.29 14.29A7.2 7.2 0 0 1 4.91 12c0-.8.14-1.57.38-2.29V6.61H1.29A12 12 0 0 0 0 12c0 1.94.46 3.77 1.29 5.39l4-3.1z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.76c1.76 0 3.34.61 4.59 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.29 6.61l4 3.1C6.23 6.87 8.88 4.76 12 4.76z"
                    />
                  </svg>
                </span>
                <span>התחברות עם Google</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleRedirectLogin}
            disabled={loading}
            className="w-full py-2 text-xs font-medium text-slate-500 hover:text-teal-700 transition cursor-pointer"
          >
            החלון לא נפתח? נסו התחברות חלופית (Redirect)
          </button>
        </div>

        <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
          <ShieldCheck className="w-3.5 h-3.5 text-teal-600" />
          <span>הכניסה פתוחה למשתמשים מאושרים בלבד</span>
        </div>
      </div>
    </div>
  );
}
