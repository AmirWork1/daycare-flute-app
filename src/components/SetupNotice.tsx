import { AlertTriangle, KeyRound } from 'lucide-react';

export function SetupNotice() {
  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-sm border border-slate-200 p-6 space-y-5">
        <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center">
          <AlertTriangle className="w-6 h-6" />
        </div>

        <div className="space-y-2">
          <h1 className="text-xl font-bold text-slate-900">נדרש חיבור ל-Firebase</h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            האפליקציה מוכנה לעבודה, אך טרם הוגדרו משתני הסביבה של פרויקט ה-Firebase שלך.
          </p>
        </div>

        <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 space-y-2.5 text-sm text-slate-700">
          <div className="flex items-center gap-2 font-semibold text-slate-800">
            <KeyRound className="w-4 h-4 text-teal-600" />
            <span>מה צריך לעשות?</span>
          </div>
          <ol className="list-decimal list-inside space-y-1.5 text-xs leading-relaxed">
            <li>העתיקו את הקובץ <code className="bg-slate-200 px-1.5 py-0.5 rounded font-mono">.env.example</code> לקובץ חדש בשם <code className="bg-slate-200 px-1.5 py-0.5 rounded font-mono">.env</code>.</li>
            <li>הזינו את מפתחות ה-Web App שלכם מ-Firebase Console.</li>
            <li>בפריסה ל-Netlify, הוסיפו את אותם משתני <code className="bg-slate-200 px-1.5 py-0.5 rounded font-mono">VITE_FIREBASE_*</code> בהגדרות האתר.</li>
            <li>הפעילו מחדש את שרת הפיתוח (<code className="bg-slate-200 px-1.5 py-0.5 rounded font-mono">npm run dev</code>).</li>
          </ol>
        </div>
      </div>
    </div>
  );
}
