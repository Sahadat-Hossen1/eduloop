import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/router';
import { useQuery } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight, Clapperboard } from 'lucide-react';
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
  const [guestPassInfo, setGuestPassInfo] = useState(null);
  const [guestPassError, setGuestPassError] = useState('');

  const topCarouselRef = useRef(null);
  const reelsCarouselRef = useRef(null);
  const bottomCarouselRef = useRef(null);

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

  const { data: videosData, isLoading: videosLoading } = useQuery({
    queryKey: ['videos', selectedCategory, searchQuery],
    queryFn: async () => {
      const { data } = await api.get('/videos', {
        params: { category: selectedCategory, search: searchQuery, isShort: false, limit: 20 },
      });
      return data.videos;
    },
  });

  const { data: reelsData } = useQuery({
    queryKey: ['reels', searchQuery],
    queryFn: async () => {
      const { data } = await api.get('/videos', {
        params: { search: searchQuery, isShort: true, limit: 15 },
      });
      return data.videos;
    },
  });

  const scrollRow = (ref, direction) => {
    if (!ref.current) return;
    ref.current.scrollBy({ left: direction * 340, behavior: 'smooth' });
  };

  const handleLogout = async () => {
    try {
      await api.post('/auth/logout');
    } catch {}
    localStorage.removeItem('skillflex_token');
    setUser(null);
    setAuthOpen(false);
  };

  const videos = videosData || [];
  const reels = reelsData || [];
  const topRow = videos.slice(0, 6);
  const bottomRow = videos.slice(6, 12);

  return (
    <div className="min-h-screen bg-skillflex-bg text-gray-100">
      <Header
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        user={user}
        onOpenAuth={() => setAuthOpen(true)}
      />

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {/* Category Pills */}
        <div className="mb-6 flex flex-wrap items-center gap-2.5">
          {CATEGORIES.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${
                  active
                    ? 'bg-skillflex-accent text-white shadow'
                    : 'border border-skillflex-border bg-skillflex-surface text-gray-300 hover:border-gray-500 hover:text-white'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* Top 16:9 Video Carousel */}
        <section className="relative">
          {videosLoading ? (
            <div className="flex gap-4 overflow-hidden">
              {[...Array(4)].map((_, i) => (
                <div
                  key={i}
                  className="h-56 w-72 flex-shrink-0 animate-pulse rounded-xl bg-skillflex-surface"
                />
              ))}
            </div>
          ) : topRow.length === 0 ? (
            <div className="rounded-xl border border-skillflex-border bg-skillflex-surface p-8 text-center text-sm text-gray-400">
              No videos found for <span className="font-semibold text-white">{selectedCategory}</span>.
              Add channels and run a YouTube sync from the Admin Dashboard.
            </div>
          ) : (
            <div className="group relative">
              <button
                type="button"
                onClick={() => scrollRow(topCarouselRef, -1)}
                className="absolute -left-3 top-1/2 z-10 -translate-y-1/2 rounded-full border border-skillflex-border bg-skillflex-bg/90 p-2 text-white shadow-lg hover:bg-skillflex-accent"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <div
                ref={topCarouselRef}
                className="no-scrollbar flex gap-4 overflow-x-auto scroll-smooth pb-2"
              >
                {topRow.map((video) => (
                  <VideoCard key={video._id} video={video} onSelect={setActiveVideo} />
                ))}
              </div>
              <button
                type="button"
                onClick={() => scrollRow(topCarouselRef, 1)}
                className="absolute -right-3 top-1/2 z-10 -translate-y-1/2 rounded-full border border-skillflex-border bg-skillflex-bg/90 p-2 text-white shadow-lg hover:bg-skillflex-accent"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </section>

        {/* Reels Section */}
        <section id="reels-section" className="my-8 border-y border-skillflex-border py-6">
          <div className="mb-4 flex items-center justify-center gap-2">
            <span className="inline-flex items-center gap-2 rounded-lg border border-skillflex-border bg-skillflex-surface px-3.5 py-1.5 text-sm font-semibold text-white">
              <Clapperboard className="h-4 w-4 text-skillflex-accent" />
              Reels
            </span>
          </div>

          {reels.length === 0 ? (
            <p className="text-center text-xs text-gray-500">No Reels synced yet.</p>
          ) : (
            <div className="relative">
              <div
                ref={reelsCarouselRef}
                className="no-scrollbar flex gap-4 overflow-x-auto scroll-smooth pb-2"
              >
                {reels.map((reel) => (
                  <ReelCard key={reel._id} video={reel} onSelect={setActiveVideo} />
                ))}
              </div>
              <button
                type="button"
                onClick={() => scrollRow(reelsCarouselRef, 1)}
                className="absolute -right-3 top-1/2 z-10 -translate-y-1/2 rounded-full border border-skillflex-border bg-skillflex-bg/90 p-2 text-white shadow-lg hover:bg-skillflex-accent"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </section>

        {/* Bottom 16:9 Video Carousel */}
        {bottomRow.length > 0 && (
          <section className="relative">
            <div
              ref={bottomCarouselRef}
              className="no-scrollbar flex gap-4 overflow-x-auto scroll-smooth pb-2"
            >
              {bottomRow.map((video) => (
                <VideoCard key={video._id} video={video} onSelect={setActiveVideo} />
              ))}
            </div>
          </section>
        )}
      </main>

      <YouTubePlayerModal
        video={activeVideo}
        onClose={() => setActiveVideo(null)}
        user={user}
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
