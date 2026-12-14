import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import {
  Home as HomeIcon,
  Clapperboard,
  Bookmark,
  User as UserIcon,
  Flame,
  LayoutDashboard,
} from 'lucide-react';
import Header from '../components/Header';
import VideoCard from '../components/VideoCard';
import ReelCard from '../components/ReelCard';
import YouTubePlayerModal from '../components/YouTubePlayerModal';
import AuthModal from '../components/AuthModal';
import api from '../utils/api';

const CATEGORIES = ['All', 'Motivational', 'Gov Job', 'Tech Stack'];

export default function Home() {
  const router = useRouter();
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeVideo, setActiveVideo] = useState(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [user, setUser] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [activeTab, setActiveTab] = useState('home');
  const [guestPassInfo, setGuestPassInfo] = useState(null);
  const [guestPassError, setGuestPassError] = useState('');
  const [videoLimit, setVideoLimit] = useState(100);
  const [reelLimit, setReelLimit] = useState(30);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const savedVideoLimit = Number(localStorage.getItem('eduloop_video_limit'));
    const savedReelLimit = Number(localStorage.getItem('eduloop_reel_limit'));
    if (savedVideoLimit > 0) setVideoLimit(savedVideoLimit);
    if (savedReelLimit > 0) setReelLimit(savedReelLimit);
  }, []);

  useEffect(() => {
    const token = localStorage.getItem('skillflex_token');
    if (token) {
      api
        .get('/auth/me')
        .then((res) => setUser(res.data.user))
        .catch(() => localStorage.removeItem('skillflex_token'));
    }
  }, []);

  useEffect(() => {
    if (!router.isReady) return;
    const urlPass = typeof router.query.pass === 'string' ? router.query.pass : null;
    const storedPass = urlPass || localStorage.getItem('eduloop_guest_pass');

    if (urlPass) {
      localStorage.setItem('eduloop_guest_pass', urlPass);
    }

    if (storedPass) {
      api
        .get('/access/verify', { params: { token: storedPass } })
        .then(({ data }) => {
          setGuestPassInfo(data);
          setGuestPassError('');
        })
        .catch(() => {
          localStorage.removeItem('eduloop_guest_pass');
          setGuestPassInfo(null);
          if (urlPass) {
            setGuestPassError('This friend access link is invalid or has expired.');
          }
        });
    }
  }, [router.isReady, router.query.pass]);

  const getRecentTagsParam = () => {
    if (typeof window === 'undefined') return '';
    try {
      const now = Date.now();
      const TEN_MINS = 10 * 60 * 1000;
      const items = JSON.parse(localStorage.getItem('eduloop_recent_interests') || '[]')
        .filter((item) => now - item.ts <= TEN_MINS)
        .map((item) => item.tag);
      return [...new Set(items)].slice(0, 8).join(',');
    } catch {
      return '';
    }
  };

  const {
    data: videosData,
    isLoading: videosLoading,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteQuery({
    queryKey: ['videos', selectedCategory, searchQuery, videoLimit],
    initialPageParam: 1,
    queryFn: async ({ pageParam = 1 }) => {
      const { data } = await api.get('/videos', {
        params: {
          category: selectedCategory,
          search: searchQuery,
          isShort: false,
          limit: videoLimit,
          page: pageParam,
          shuffle: 'true',
          recentTags: getRecentTagsParam(),
        },
      });
      return data;
    },
    getNextPageParam: (lastPage) => (lastPage?.hasMore ? lastPage.page + 1 : undefined),
    staleTime: 0,
    refetchOnMount: 'always',
  });

  const loadMoreRef = useRef(null);

  useEffect(() => {
    const el = loadMoreRef.current;
    if (!el || !hasNextPage) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasNextPage && !isFetchingNextPage) {
          fetchNextPage();
        }
      },
      { rootMargin: '300px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  const { data: reelsData } = useQuery({
    queryKey: ['reels', searchQuery, reelLimit],
    queryFn: async () => {
      const { data } = await api.get('/videos', {
        params: { search: searchQuery, isShort: true, limit: reelLimit },
      });
      return data.videos;
    },
  });

  const handleLogout = async () => {
    try {
      await api.post('/auth/logout');
    } catch {}
    localStorage.removeItem('skillflex_token');
    setUser(null);
    setAuthOpen(false);
  };

  const videos = videosData?.pages?.flatMap((page) => page.videos) || [];
  const reels = reelsData || [];
  const topVideos = videos.slice(0, 4);
  const remainingVideos = videos.slice(4);

  const scrollToSection = (id, tab) => {
    setActiveTab(tab);
    if (tab === 'home') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-[#0f0f0f] text-[#f1f1f1] pb-16 sm:pb-8">
      <Header
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        user={user}
        onOpenAuth={() => setAuthOpen(true)}
        onToggleSidebar={() => setSidebarOpen((prev) => !prev)}
      />

      <div className="flex">
        {/* Desktop Sidebar */}
        <aside
          className={`hidden lg:flex flex-col flex-shrink-0 sticky top-14 h-[calc(100vh-3.5rem)] overflow-y-auto bg-[#0f0f0f] px-3 py-3 transition-all ${
            sidebarOpen ? 'w-60' : 'w-[72px] items-center px-1.5'
          }`}
        >
          <button
            type="button"
            onClick={() => scrollToSection('top', 'home')}
            className={`flex items-center gap-5 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
              activeTab === 'home' ? 'bg-[#272727] text-white' : 'text-[#f1f1f1] hover:bg-[#272727]'
            } ${!sidebarOpen ? 'flex-col gap-1 px-2 py-3 text-[10px]' : ''}`}
          >
            <HomeIcon className="h-5 w-5 flex-shrink-0" />
            <span>Home</span>
          </button>

          <button
            type="button"
            onClick={() => scrollToSection('reels-section', 'reels')}
            className={`mt-1 flex items-center gap-5 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
              activeTab === 'reels' ? 'bg-[#272727] text-white' : 'text-[#f1f1f1] hover:bg-[#272727]'
            } ${!sidebarOpen ? 'flex-col gap-1 px-2 py-3 text-[10px]' : ''}`}
          >
            <Clapperboard className="h-5 w-5 flex-shrink-0" />
            <span>Reels</span>
          </button>

          {sidebarOpen && (
            <>
              <div className="my-3 border-t border-[#272727]" />
              <p className="px-3 pb-2 text-xs font-semibold uppercase tracking-wider text-[#aaaaaa]">
                Explore
              </p>
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`flex items-center gap-5 rounded-xl px-3 py-2 text-sm transition ${
                    selectedCategory === cat
                      ? 'bg-[#272727] font-medium text-white'
                      : 'text-[#f1f1f1] hover:bg-[#272727]'
                  }`}
                >
                  <Flame className="h-4 w-4 flex-shrink-0 text-[#aaaaaa]" />
                  <span>{cat}</span>
                </button>
              ))}

              {user?.role === 'admin' && (
                <>
                  <div className="my-3 border-t border-[#272727]" />
                  <Link
                    href="/dashboard"
                    className="flex items-center gap-5 rounded-xl px-3 py-2.5 text-sm font-medium text-[#f1f1f1] hover:bg-[#272727]"
                  >
                    <LayoutDashboard className="h-5 w-5 flex-shrink-0" />
                    <span>Dashboard</span>
                  </Link>
                </>
              )}
            </>
          )}
        </aside>

        {/* Main Content */}
        <main className="min-w-0 flex-1 sm:px-6 sm:py-3">
          {/* Category Chips */}
          <div className="sticky top-14 z-30 bg-[#0f0f0f]/95 backdrop-blur-md px-3 py-2.5 sm:px-0">
            <div className="no-scrollbar flex items-center gap-2 overflow-x-auto">
              {CATEGORIES.map((cat) => {
                const active = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`flex-shrink-0 rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                      active
                        ? 'bg-[#f1f1f1] text-[#0f0f0f]'
                        : 'bg-[#272727] text-[#f1f1f1] hover:bg-[#3f3f3f]'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>

          {guestPassError && (
            <div className="mx-3 mb-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-xs text-red-300 sm:mx-0">
              {guestPassError}
            </div>
          )}

          {/* Top Videos Grid */}
          <section className="mt-1 sm:mt-4">
            {videosLoading ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {[...Array(4)].map((_, i) => (
                  <div key={i} className="flex flex-col gap-3">
                    <div className="aspect-video w-full animate-pulse bg-[#272727] sm:rounded-xl" />
                    <div className="flex gap-3 px-3 sm:px-0">
                      <div className="h-9 w-9 flex-shrink-0 animate-pulse rounded-full bg-[#272727]" />
                      <div className="flex-1 space-y-2">
                        <div className="h-4 w-4/5 animate-pulse rounded bg-[#272727]" />
                        <div className="h-3 w-1/2 animate-pulse rounded bg-[#272727]" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : topVideos.length === 0 ? (
              <div className="mx-3 rounded-xl bg-[#181818] p-8 text-center text-sm text-[#aaaaaa] sm:mx-0">
                No videos found for <span className="font-semibold text-white">{selectedCategory}</span>.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-1 sm:grid-cols-2 sm:gap-x-4 sm:gap-y-8 lg:grid-cols-3 xl:grid-cols-4">
                {topVideos.map((video) => (
                  <VideoCard key={video._id} video={video} onSelect={setActiveVideo} />
                ))}
              </div>
            )}
          </section>

          {/* Reels / Shorts Shelf */}
          {reels.length > 0 && (
            <section id="reels-section" className="my-6 border-y border-[#272727] py-5 sm:my-8">
              <div className="mb-4 flex items-center gap-2 px-3 sm:px-0">
                <Clapperboard className="h-5 w-5 text-[#ff0000]" />
                <h2 className="text-lg font-bold text-white">Reels</h2>
              </div>

              <div className="grid grid-cols-2 gap-2 px-3 sm:grid-cols-3 sm:gap-4 sm:px-0 md:grid-cols-4 lg:grid-cols-5">
                {reels.slice(0, 10).map((reel) => (
                  <ReelCard key={reel._id} video={reel} onSelect={setActiveVideo} />
                ))}
              </div>
            </section>
          )}

          {/* Remaining Videos Grid */}
          {remainingVideos.length > 0 && (
            <section className="mt-4">
              <div className="grid grid-cols-1 gap-1 sm:grid-cols-2 sm:gap-x-4 sm:gap-y-8 lg:grid-cols-3 xl:grid-cols-4">
                {remainingVideos.map((video) => (
                  <VideoCard key={video._id} video={video} onSelect={setActiveVideo} />
                ))}
              </div>
            </section>
          )}

          {/* Infinite Scroll Sentinel */}
          <div ref={loadMoreRef} className="flex justify-center py-6">
            {isFetchingNextPage && (
              <span className="text-xs text-[#aaaaaa]">Loading more videos...</span>
            )}
          </div>
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 flex h-14 items-center justify-around border-t border-[#272727] bg-[#0f0f0f] sm:hidden">
        <button
          type="button"
          onClick={() => scrollToSection('top', 'home')}
          className={`flex flex-col items-center gap-0.5 text-[10px] ${
            activeTab === 'home' ? 'text-white' : 'text-[#aaaaaa]'
          }`}
        >
          <HomeIcon className="h-5 w-5" />
          <span>Home</span>
        </button>

        <button
          type="button"
          onClick={() => scrollToSection('reels-section', 'reels')}
          className={`flex flex-col items-center gap-0.5 text-[10px] ${
            activeTab === 'reels' ? 'text-white' : 'text-[#aaaaaa]'
          }`}
        >
          <Clapperboard className="h-5 w-5" />
          <span>Reels</span>
        </button>

        <button
          type="button"
          onClick={() => setSelectedCategory('All')}
          className="flex flex-col items-center gap-0.5 text-[10px] text-[#aaaaaa]"
        >
          <Bookmark className="h-5 w-5" />
          <span>Saved</span>
        </button>

        <button
          type="button"
          onClick={() => {
            if (user?.role === 'admin') {
              router.push('/dashboard');
            } else {
              setAuthOpen(true);
            }
          }}
          className="flex flex-col items-center gap-0.5 text-[10px] text-[#aaaaaa]"
        >
          <UserIcon className="h-5 w-5" />
          <span>Profile</span>
        </button>
      </nav>

      <YouTubePlayerModal
        video={activeVideo}
        onClose={() => setActiveVideo(null)}
        user={user}
        relatedVideos={videos}
        onSelectVideo={setActiveVideo}
      />

      <AuthModal
        isOpen={authOpen}
        onClose={() => setAuthOpen(false)}
        onAuthSuccess={setUser}
        user={user}
        onLogout={handleLogout}
      />
    </div>
  );
}
