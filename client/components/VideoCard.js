import { MoreVertical } from 'lucide-react';

const formatCount = (num = 0) => {
  if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
  if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
  return String(num);
};

export default function VideoCard({ video, onSelect }) {
  const channelName = video.channelTitle || 'EduLoop';
  const channelInitial = channelName[0]?.toUpperCase() || 'E';

  return (
    <div
      onClick={() => onSelect(video)}
      className="group flex w-full cursor-pointer flex-col"
    >
      {/* Thumbnail: Edge-to-edge on mobile, rounded-xl on desktop */}
      <div className="relative aspect-video w-full overflow-hidden bg-[#181818] sm:rounded-xl">
        <img
          src={video.thumbnailUrl}
          alt={video.title}
          className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.02]"
        />
        <span className="absolute bottom-2 right-2 rounded bg-black/80 px-1.5 py-0.5 text-xs font-medium text-white">
          {video.durationFormatted || '12:00'}
        </span>
      </div>

      {/* Info Row: Channel Avatar + Title + Metadata + 3-dot */}
      <div className="flex items-start gap-3 px-3 pt-3 pb-4 sm:px-0 sm:pb-1">
        <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-[#2563eb] text-sm font-semibold text-white">
          {channelInitial}
        </div>

        <div className="min-w-0 flex-1">
          <h3 className="line-clamp-2 text-sm font-medium leading-snug text-[#f1f1f1] group-hover:text-white sm:text-[15px]">
            {video.title}
          </h3>
          <p className="mt-1 line-clamp-1 text-xs text-[#aaaaaa]">
            {channelName} • {formatCount(video.viewCount)} views • {formatCount(video.likeCount)} likes
          </p>
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onSelect(video);
          }}
          aria-label="More options"
          className="-mr-1.5 flex-shrink-0 rounded-full p-1 text-[#aaaaaa] hover:bg-[#272727] hover:text-white"
        >
          <MoreVertical className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
