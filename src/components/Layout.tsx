import type { ReactNode } from 'react';
import type { User } from 'firebase/auth';
import { CalendarPlus, Users, BarChart3, LogOut, Baby, Music } from 'lucide-react';
import type { AppTab } from '../types/models';

interface LayoutProps {
  user: User;
  activeTab: AppTab;
  onTabChange: (tab: AppTab) => void;
  onSignOut: () => void;
  children: ReactNode;
}

const NAV_ITEMS: Array<{ id: AppTab; label: string; icon: typeof CalendarPlus }> = [
  { id: 'daily', label: 'רישום יומי', icon: CalendarPlus },
  { id: 'clients', label: 'לקוחות', icon: Users },
  { id: 'summary', label: 'סיכום חודשי', icon: BarChart3 },
];

export function Layout({
  user,
  activeTab,
  onTabChange,
  onSignOut,
  children,
}: LayoutProps) {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Sticky Top Header + Navigation Tabs (מונע הסתרה ע"י הבאדג' התחתון של Netlify במובייל) */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200/90 pt-safe shadow-2xs">
        <div className="max-w-lg mx-auto px-4">
          {/* Brand & Sign Out Row */}
          <div className="h-14 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-teal-600 to-teal-700 flex items-center justify-center shrink-0 shadow-sm">
                <Baby className="w-4 h-4 text-amber-200 translate-x-0.5 translate-y-0.5" />
                <Music className="w-3.5 h-3.5 text-white -translate-x-0.5 -translate-y-0.5" />
              </div>
              <div className="min-w-0">
                <h1 className="text-sm font-bold text-slate-900 truncate">
                  תינוקייה וחליל צד
                </h1>
                <p className="text-[11px] text-slate-500 truncate">
                  {user.displayName || user.email}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onSignOut}
              title="התנתקות"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium text-slate-600 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer shrink-0"
            >
              <LogOut className="w-4 h-4" />
              <span>יציאה</span>
            </button>
          </div>

          {/* Top Navigation Bar */}
          <nav aria-label="ניווט ראשי" className="pb-2.5">
            <div className="grid grid-cols-3 gap-1.5 bg-slate-100/90 p-1 rounded-2xl">
              {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
                const isActive = activeTab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => onTabChange(id)}
                    className={`flex items-center justify-center gap-1.5 h-10 rounded-xl text-xs transition cursor-pointer ${
                      isActive
                        ? 'bg-white text-teal-700 font-extrabold shadow-xs'
                        : 'text-slate-600 hover:text-slate-900 font-semibold'
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        isActive ? 'stroke-[2.4]' : 'stroke-[1.9]'
                      }`}
                    />
                    <span className="truncate">{label}</span>
                  </button>
                );
              })}
            </div>
          </nav>
        </div>
      </header>

      {/* Main Content (מרווח תחתון נדיב כך שגם הכרטיס האחרון לא יוסתר ע"י באדג'ים בתחתית) */}
      <main className="flex-1 max-w-lg w-full mx-auto px-4 pt-4 pb-24 pb-safe">
        {children}
      </main>
    </div>
  );
}
