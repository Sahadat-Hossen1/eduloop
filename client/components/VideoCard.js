import { Eye, ThumbsUp, Play } from 'lucide-react';

const formatCount = (num = 0) => {
  if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
  if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
  return String(num);
};

export default function VideoCard({ video, onSelect }) {
  return (
    <div
      onClick={() => onSelect(video)}
      className="group w-72 flex-shrink-0 cursor-pointer overflow-hidden rounded-xl border border-skillflex-border bg-skillflex-card transition hover:border-skillflex-accent/70"
    >
      <div className="relative aspect-video w-full overflow-hidden bg-black">
        <img
          src={video.thumbnailUrl}
          alt={video.title}
          className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
        />
        <div className="absolute inset-0 flex items-center justify-center bg-black/20 opacity-0 transition group-hover:opacity-100">
          <div className="rounded-full bg-skillflex-accent/90 p-3 text-white shadow-lg">
            <Play className="h-5 w-5 fill-current" />
          </div>
        </div>
        <span className="absolute bottom-2 right-2 rounded bg-black/80 px-1.5 py-0.5 text-[11px] font-medium text-white">
          {video.durationFormatted || '16:9'}
        </span>
      </div>

      <div className="p-3">
        <h3 className="line-clamp-1 text-sm font-semibold text-white group-hover:text-blue-400">
          {video.title}
        </h3>
        <p className="mt-1 text-xs text-gray-400">By {video.channelTitle || 'SkillFlex'}</p>

        {video.tags?.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1">
            {video.tags.slice(0, 2).map((tag) => (
              <span
                key={tag}
                className="rounded bg-skillflex-surface px-1.5 py-0.5 text-[10px] text-gray-300"
              >
                {tag}
              </span>
            ))}
          </div>
        )}

        <div className="mt-2.5 flex items-center gap-3 text-xs text-gray-400">
          <span className="flex items-center gap-1">
            <Eye className="h-3.5 w-3.5" />
            {formatCount(video.viewCount)} Views
          </span>
          <span className="flex items-center gap-1">
            <ThumbsUp className="h-3.5 w-3.5" />
            {formatCount(video.likeCount)}
          </span>
        </div>
      </div>
    </div>
  );
}
