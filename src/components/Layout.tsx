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
      {/* Top Header */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200/80 pt-safe">
        <div className="max-w-lg mx-auto px-4 h-14 flex items-center justify-between gap-3">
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
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-lg w-full mx-auto px-4 pt-4 pb-24">
        {children}
      </main>

      {/* Bottom Mobile Navigation */}
      <nav className="fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200 pb-safe">
        <div className="max-w-lg mx-auto grid grid-cols-3 h-16 px-2">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const isActive = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onTabChange(id)}
                className={`flex flex-col items-center justify-center gap-1 rounded-2xl my-1 transition cursor-pointer ${
                  isActive
                    ? 'text-teal-700 bg-teal-50/90 font-bold'
                    : 'text-slate-500 hover:text-slate-800 font-medium'
                }`}
              >
                <Icon className={`w-5 h-5 ${isActive ? 'stroke-[2.4]' : 'stroke-[1.9]'}`} />
                <span className="text-[11px] leading-none">{label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
