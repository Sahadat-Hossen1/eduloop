import Link from 'next/link';
import { Search, Bell, ChevronDown, Clapperboard } from 'lucide-react';

export default function Header({ searchQuery, onSearchChange, user, onOpenAuth }) {
  return (
    <header className="sticky top-0 z-40 border-b border-skillflex-border bg-skillflex-bg/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-skillflex-accent font-bold text-white shadow-sm">
            S
          </div>
          <span className="text-lg font-bold tracking-tight text-white">SkillFlex</span>
        </Link>

        <div className="relative flex-1 max-w-xl">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search ..."
            className="w-full rounded-lg border border-skillflex-border bg-skillflex-surface py-2 pl-10 pr-4 text-sm text-gray-100 placeholder-gray-400 focus:border-skillflex-accent focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/#reels-section"
            className="flex items-center gap-1.5 rounded-lg border border-skillflex-border bg-skillflex-surface px-3 py-1.5 text-xs font-medium text-gray-200 hover:border-skillflex-accent hover:text-white"
          >
            <Clapperboard className="h-3.5 w-3.5 text-skillflex-accent" />
            Reels
          </Link>

          <button
            type="button"
            aria-label="Notifications"
            className="rounded-lg p-2 text-gray-400 hover:bg-skillflex-surface hover:text-white"
          >
            <Bell className="h-5 w-5" />
          </button>

          <span className="hidden rounded-md border border-skillflex-border bg-skillflex-surface px-2 py-1 text-xs font-medium text-gray-300 sm:inline-block">
            EN
          </span>

          {user?.role === 'admin' ? (
            <Link
              href="/dashboard"
              className="flex items-center gap-1.5 rounded-lg border border-skillflex-border bg-skillflex-surface px-3 py-1.5 text-sm font-medium text-gray-200 hover:border-skillflex-accent"
            >
              <span>{user.name}</span>
              <ChevronDown className="h-4 w-4 text-gray-400" />
            </Link>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="flex items-center gap-1.5 rounded-lg border border-skillflex-border bg-skillflex-surface px-3 py-1.5 text-sm font-medium text-gray-200 hover:border-skillflex-accent"
            >
              <span>{user ? user.name : 'Sign In'}</span>
              <ChevronDown className="h-4 w-4 text-gray-400" />
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
