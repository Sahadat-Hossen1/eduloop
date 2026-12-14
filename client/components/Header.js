import { useState } from 'react';
import Link from 'next/link';
import { Search, Bell, Menu, ArrowLeft, X, User } from 'lucide-react';

export default function Header({
  searchQuery,
  onSearchChange,
  user,
  onOpenAuth,
  onToggleSidebar,
}) {
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 h-14 bg-[#0f0f0f]/95 backdrop-blur-md">
      {/* Mobile Search Overlay */}
      {mobileSearchOpen ? (
        <div className="flex h-full items-center gap-2 px-3 sm:hidden">
          <button
            type="button"
            onClick={() => setMobileSearchOpen(false)}
            aria-label="Close search"
            className="rounded-full p-2 text-white hover:bg-[#272727]"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div className="relative flex-1">
            <input
              type="text"
              autoFocus
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search EduLoop..."
              className="w-full rounded-full bg-[#272727] py-2 pl-4 pr-9 text-sm text-white placeholder-gray-400 focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="flex h-full items-center justify-between gap-4 px-3 sm:px-4">
          {/* Left: Hamburger (Desktop) + Logo */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onToggleSidebar}
              aria-label="Toggle sidebar"
              className="hidden rounded-full p-2 text-white hover:bg-[#272727] lg:inline-flex"
            >
              <Menu className="h-5 w-5" />
            </button>

            <Link href="/" className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#2563eb] text-sm font-bold text-white">
                E
              </div>
              <span className="text-lg font-bold tracking-tight text-white">EduLoop</span>
            </Link>
          </div>

          {/* Center: Desktop YouTube Search Bar */}
          <div className="hidden max-w-[600px] flex-1 items-center sm:flex">
            <div className="flex w-full items-center overflow-hidden rounded-full border border-[#303030] bg-[#121212] focus-within:border-[#1c62b9]">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search"
                className="w-full bg-transparent px-4 py-2 text-sm text-white placeholder-gray-400 focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  className="px-2 text-gray-400 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
              <button
                type="button"
                aria-label="Search"
                className="flex h-9 items-center justify-center border-l border-[#303030] bg-[#222222] px-5 text-white hover:bg-[#2a2a2a]"
              >
                <Search className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Right: Bell, Mobile Search, User Avatar */}
          <div className="flex items-center gap-1 sm:gap-2">
            <button
              type="button"
              aria-label="Notifications"
              className="rounded-full p-2 text-white hover:bg-[#272727]"
            >
              <Bell className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={() => setMobileSearchOpen(true)}
              aria-label="Search"
              className="rounded-full p-2 text-white hover:bg-[#272727] sm:hidden"
            >
              <Search className="h-5 w-5" />
            </button>

            {user?.role === 'admin' ? (
              <Link
                href="/dashboard"
                title={user.name}
                className="ml-1 flex h-8 w-8 items-center justify-center rounded-full bg-[#2563eb] text-sm font-semibold text-white hover:opacity-90"
              >
                {user.name?.[0]?.toUpperCase() || 'A'}
              </Link>
            ) : (
              <button
                type="button"
                onClick={onOpenAuth}
                aria-label="Account"
                className="ml-1 flex h-8 w-8 items-center justify-center rounded-full bg-[#272727] text-sm font-semibold text-white hover:bg-[#3f3f3f]"
              >
                {user ? user.name?.[0]?.toUpperCase() : <User className="h-4 w-4" />}
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
