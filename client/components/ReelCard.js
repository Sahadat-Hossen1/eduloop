import { Eye, Heart, Play } from 'lucide-react';

const formatCount = (num = 0) => {
  if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
  if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
  return String(num);
};

export default function ReelCard({ video, onSelect }) {
  return (
    <div
      onClick={() => onSelect(video)}
      className="group relative w-44 flex-shrink-0 cursor-pointer overflow-hidden rounded-xl border border-skillflex-border bg-skillflex-card transition hover:border-skillflex-accent/70"
    >
      <div className="relative aspect-[9/16] w-full overflow-hidden bg-black">
        <img
          src={video.thumbnailUrl}
          alt={video.title}
          className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent" />
        <div className="absolute inset-0 flex items-center justify-center opacity-0 transition group-hover:opacity-100">
          <div className="rounded-full bg-red-600/90 p-2.5 text-white shadow-lg">
            <Play className="h-5 w-5 fill-current" />
          </div>
        </div>

        <div className="absolute bottom-0 left-0 right-0 p-3">
          <h3 className="line-clamp-2 text-xs font-semibold text-white">{video.title}</h3>
          <p className="mt-1 text-[11px] text-gray-300">{video.channelTitle || 'SkillFlex'}</p>
          <div className="mt-1.5 flex items-center gap-2.5 text-[11px] text-gray-300">
            <span className="flex items-center gap-1">
              <Eye className="h-3 w-3" />
              {formatCount(video.viewCount)}
            </span>
            <span className="flex items-center gap-1">
              <Heart className="h-3 w-3 text-red-400" />
              {formatCount(video.likeCount)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
