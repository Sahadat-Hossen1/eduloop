import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ThumbsUp,
  ThumbsDown,
  Share2,
  Bookmark,
  MessageSquare,
  Send,
} from 'lucide-react';
import api from '../utils/api';

const formatCount = (num = 0) => {
  if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
  if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
  return String(num);
};

export default function YouTubePlayerModal({
  video,
  onClose,
  user,
  relatedVideos = [],
  onSelectVideo,
}) {
  const playerRef = useRef(null);
  const [liked, setLiked] = useState(false);
  const [disliked, setDisliked] = useState(false);
  const [saved, setSaved] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [comments, setComments] = useState([]);

  useEffect(() => {
    if (!video) return;
    setLiked(false);
    setDisliked(false);
    setComments([]);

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
      if (playerRef.current && typeof playerRef.current.destroy === 'function') {
        playerRef.current.destroy();
      }
      playerRef.current = new window.YT.Player('skillflex-yt-player', {
        videoId: video.youtubeVideoId,
        playerVars: {
          autoplay: 1,
          controls: 1,
          modestbranding: 1,
          rel: 0,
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
        artwork: video.thumbnailUrl
          ? [{ src: video.thumbnailUrl, sizes: '512x512', type: 'image/jpeg' }]
          : [],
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

  const channelName = video.channelTitle || 'EduLoop';
  const channelInitial = channelName[0]?.toUpperCase() || 'E';
  const publishDate = video.publishedAt
    ? new Date(video.publishedAt).toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      })
    : 'Recently';

  const handleAddComment = (e) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    setComments((prev) => [
      {
        id: Date.now(),
        author: user?.name || 'Guest',
        text: commentText.trim(),
        time: 'Just now',
      },
      ...prev,
    ]);
    setCommentText('');
  };

  const handleShare = () => {
    const url = `https://www.youtube.com/watch?v=${video.youtubeVideoId}`;
    if (navigator.share) {
      navigator.share({ title: video.title, url }).catch(() => {});
    } else if (navigator.clipboard) {
      navigator.clipboard.writeText(url);
    }
  };

  const upNext = relatedVideos
    .filter((v) => v._id !== video._id)
    .slice(0, 12);

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-[#0f0f0f] text-[#f1f1f1]">
      {/* Top Bar */}
      <div className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-[#272727] bg-[#0f0f0f]/95 px-3 backdrop-blur-md sm:px-6">
        <button
          type="button"
          onClick={onClose}
          className="flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-medium text-white hover:bg-[#272727]"
        >
          <ArrowLeft className="h-5 w-5" />
          <span>Back to Feed</span>
        </button>

        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#2563eb] text-sm font-bold text-white">
            E
          </div>
          <span className="text-base font-bold text-white">EduLoop</span>
        </div>
      </div>

      {/* YouTube Watch Page Grid */}
      <div className="mx-auto grid max-w-[1600px] grid-cols-1 gap-6 px-0 py-0 sm:px-6 sm:py-6 lg:grid-cols-12">
        {/* Left: Primary Video + Info + Comments */}
        <div className="lg:col-span-8">
          {/* 16:9 Player */}
          <div className="relative aspect-video w-full overflow-hidden bg-black sm:rounded-xl">
            <div id="skillflex-yt-player" className="h-full w-full" />
          </div>

          <div className="px-3 py-3 sm:px-0">
            {/* Title */}
            <h1 className="text-base font-bold leading-snug text-white sm:text-xl">
              {video.title}
            </h1>

            {/* Channel & Action Buttons */}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#2563eb] text-base font-bold text-white">
                  {channelInitial}
                </div>
                <div>
                  <p className="text-sm font-semibold text-white">{channelName}</p>
                  <p className="text-xs text-[#aaaaaa]">{video.category || 'Education'}</p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {/* Like / Dislike Pill */}
                <div className="flex items-center overflow-hidden rounded-full bg-[#272727]">
                  <button
                    type="button"
                    onClick={() => {
                      setLiked((prev) => !prev);
                      setDisliked(false);
                    }}
                    className={`flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium transition hover:bg-[#3f3f3f] ${
                      liked ? 'text-blue-400' : 'text-white'
                    }`}
                  >
                    <ThumbsUp className="h-4 w-4" />
                    <span>{formatCount((video.likeCount || 0) + (liked ? 1 : 0))}</span>
                  </button>
                  <div className="h-5 w-px bg-[#3f3f3f]" />
                  <button
                    type="button"
                    onClick={() => {
                      setDisliked((prev) => !prev);
                      setLiked(false);
                    }}
                    className={`px-3 py-2 text-xs transition hover:bg-[#3f3f3f] ${
                      disliked ? 'text-red-400' : 'text-white'
                    }`}
                    aria-label="Dislike"
                  >
                    <ThumbsDown className="h-4 w-4" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleShare}
                  className="flex items-center gap-1.5 rounded-full bg-[#272727] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#3f3f3f]"
                >
                  <Share2 className="h-4 w-4" />
                  <span>Share</span>
                </button>

                <button
                  type="button"
                  onClick={() => setSaved((prev) => !prev)}
                  className={`flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-medium transition ${
                    saved ? 'bg-white text-black' : 'bg-[#272727] text-white hover:bg-[#3f3f3f]'
                  }`}
                >
                  <Bookmark className="h-4 w-4" />
                  <span>{saved ? 'Saved' : 'Save'}</span>
                </button>
              </div>
            </div>

            {/* Description Box (Views + Publish Date + Tags) */}
            <div className="mt-4 rounded-xl bg-[#272727] p-3 text-sm">
              <div className="flex flex-wrap items-center gap-2 font-semibold text-white">
                <span>{formatCount(video.viewCount)} views</span>
                <span>•</span>
                <span>{publishDate}</span>
              </div>
              {video.tags?.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {video.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-md bg-[#181818] px-2 py-0.5 text-xs text-blue-300"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Comments Section */}
            <div className="mt-6">
              <div className="mb-4 flex items-center gap-2">
                <MessageSquare className="h-5 w-5 text-white" />
                <h2 className="text-base font-bold text-white">
                  {comments.length} Comments
                </h2>
              </div>

              <form onSubmit={handleAddComment} className="mb-5 flex items-center gap-3">
                <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-[#2563eb] text-sm font-semibold text-white">
                  {user?.name?.[0]?.toUpperCase() || 'G'}
                </div>
                <input
                  type="text"
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="Add a comment..."
                  className="flex-1 border-b border-[#3f3f3f] bg-transparent py-1.5 text-sm text-white placeholder-[#aaaaaa] focus:border-white focus:outline-none"
                />
                <button
                  type="submit"
                  className="rounded-full bg-[#2563eb] p-2 text-white hover:bg-blue-600"
                  aria-label="Post comment"
                >
                  <Send className="h-4 w-4" />
                </button>
              </form>

              <div className="space-y-4">
                {comments.map((c) => (
                  <div key={c.id} className="flex gap-3">
                    <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-[#272727] text-xs font-semibold text-white">
                      {c.author[0]?.toUpperCase()}
                    </div>
                    <div>
                      <div className="flex items-center gap-2 text-xs">
                        <span className="font-semibold text-white">@{c.author}</span>
                        <span className="text-[#aaaaaa]">{c.time}</span>
                      </div>
                      <p className="mt-1 text-sm text-[#f1f1f1]">{c.text}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Right: Up Next / Related Videos */}
        <div className="px-3 pb-8 sm:px-0 lg:col-span-4">
          <h3 className="mb-3 text-sm font-bold text-white">Up next</h3>
          <div className="space-y-3">
            {upNext.map((item) => (
              <div
                key={item._id}
                onClick={() => onSelectVideo && onSelectVideo(item)}
                className="group flex cursor-pointer gap-2.5"
              >
                <div className="relative aspect-video w-40 flex-shrink-0 overflow-hidden rounded-lg bg-[#181818]">
                  <img
                    src={item.thumbnailUrl}
                    alt={item.title}
                    className="h-full w-full object-cover transition group-hover:scale-105"
                  />
                  <span className="absolute bottom-1 right-1 rounded bg-black/80 px-1 py-0.5 text-[10px] font-medium text-white">
                    {item.durationFormatted || '12:00'}
                  </span>
                </div>
                <div className="min-w-0 flex-1">
                  <h4 className="line-clamp-2 text-xs font-semibold leading-snug text-[#f1f1f1] group-hover:text-white sm:text-sm">
                    {item.title}
                  </h4>
                  <p className="mt-1 truncate text-xs text-[#aaaaaa]">
                    {item.channelTitle || 'EduLoop'}
                  </p>
                  <p className="text-xs text-[#aaaaaa]">
                    {formatCount(item.viewCount)} views
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
