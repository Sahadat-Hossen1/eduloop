import { MoreVertical } from 'lucide-react';

const formatCount = (num = 0) => {
  if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
  if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
  return String(num);
};

export default function ReelCard({ video, onSelect }) {
  return (
    <div
      onClick={() => onSelect(video)}
      className="group relative aspect-[9/16] w-full cursor-pointer overflow-hidden rounded-xl bg-[#181818]"
    >
      <img
        src={video.thumbnailUrl}
        alt={video.title}
        className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-transparent" />

      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onSelect(video);
        }}
        aria-label="More options"
        className="absolute right-1.5 top-2 rounded-full p-1 text-white/90 hover:bg-black/40"
      >
        <MoreVertical className="h-4 w-4" />
      </button>

      <div className="absolute bottom-0 left-0 right-0 p-2.5">
        <h3 className="line-clamp-2 text-[13px] font-semibold leading-tight text-white">
          {video.title}
        </h3>
        <p className="mt-1 text-[11px] font-medium text-gray-300">
          {formatCount(video.viewCount)} views
        </p>
      </div>
    </div>
  );
}
