import { useEffect, useRef, useState } from 'react';
import { X, Play, Pause, Volume2, VolumeX, Maximize } from 'lucide-react';
import api from '../utils/api';

export default function YouTubePlayerModal({ video, onClose, user }) {
  const playerRef = useRef(null);
  const containerRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(false);

  useEffect(() => {
    if (!video) return;

    if (typeof window !== 'undefined') {
      try {
        const now = Date.now();
        const TEN_MINS = 10 * 60 * 1000;
        const existing = JSON.parse(localStorage.getItem('eduloop_recent_interests') || '[]')
          .filter((item) => now - item.ts <= TEN_MINS);
        const newTags = [...(video.tags || []), video.category].filter(Boolean);
        newTags.forEach((tag) => {
          existing.unshift({ tag: String(tag).toLowerCase(), ts: now });
        });
        localStorage.setItem('eduloop_recent_interests', JSON.stringify(existing.slice(0, 30)));
      } catch {
        // ignore storage errors
      }
    }

    if (user) {
      api
        .post('/videos/history', {
          videoId: video.youtubeVideoId,
          title: video.title,
          isShort: Boolean(video.isShort),
          thumbnailUrl: video.thumbnailUrl || '',
          channelTitle: video.channelTitle || '',
          progressSeconds: 0,
        })
        .catch(() => {});
    }

    const loadPlayer = () => {
      if (!window.YT || !window.YT.Player) return;
      playerRef.current = new window.YT.Player('skillflex-yt-player', {
        videoId: video.youtubeVideoId,
        playerVars: {
          autoplay: 1,
          controls: 1,
          modestbranding: 1,
          rel: 0,
        },
        events: {
          onStateChange: (event) => {
            setIsPlaying(event.data === window.YT.PlayerState.PLAYING);
          },
        },
      });
    };

    if (!window.YT) {
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      window.onYouTubeIframeAPIReady = loadPlayer;
      document.body.appendChild(tag);
    } else {
      loadPlayer();
    }

    if ('mediaSession' in navigator) {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: video.title || 'EduLoop Video',
        artist: video.channelTitle || 'EduLoop',
        album: 'EduLoop',
        artwork: video.thumbnailUrl ? [{ src: video.thumbnailUrl, sizes: '512x512', type: 'image/jpeg' }] : [],
      });
      navigator.mediaSession.setActionHandler('play', () => playerRef.current?.playVideo?.());
      navigator.mediaSession.setActionHandler('pause', () => playerRef.current?.pauseVideo?.());
    }

    return () => {
      if ('mediaSession' in navigator) {
        navigator.mediaSession.metadata = null;
      }
      if (playerRef.current && typeof playerRef.current.destroy === 'function') {
        playerRef.current.destroy();
      }
    };
  }, [video, user]);

  if (!video) return null;

  const togglePlay = () => {
    if (!playerRef.current) return;
    if (isPlaying) {
      playerRef.current.pauseVideo();
    } else {
      playerRef.current.playVideo();
    }
  };

  const toggleMute = () => {
    if (!playerRef.current) return;
    if (isMuted) {
      playerRef.current.unMute();
      setIsMuted(false);
    } else {
      playerRef.current.mute();
      setIsMuted(true);
    }
  };

  const toggleFullscreen = () => {
    if (containerRef.current?.requestFullscreen) {
      containerRef.current.requestFullscreen();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
      <div
        ref={containerRef}
        className="w-full max-w-4xl overflow-hidden rounded-2xl border border-skillflex-border bg-skillflex-surface shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-skillflex-border px-4 py-3">
          <div>
            <h2 className="text-base font-semibold text-white">{video.title}</h2>
            <p className="text-xs text-gray-400">{video.channelTitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-gray-400 hover:bg-skillflex-card hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="relative aspect-video w-full bg-black">
          <div id="skillflex-yt-player" className="h-full w-full" />
        </div>

        <div className="flex items-center justify-between border-t border-skillflex-border bg-skillflex-card px-4 py-2.5">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={togglePlay}
              className="flex items-center gap-1.5 rounded-lg bg-skillflex-accent px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-600"
            >
              {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              {isPlaying ? 'Pause' : 'Play'}
            </button>
            <button
              type="button"
              onClick={toggleMute}
              className="rounded-lg border border-skillflex-border bg-skillflex-surface p-1.5 text-gray-300 hover:text-white"
            >
              {isMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
          </div>

          <button
            type="button"
            onClick={toggleFullscreen}
            className="rounded-lg border border-skillflex-border bg-skillflex-surface p-1.5 text-gray-300 hover:text-white"
          >
            <Maximize className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
