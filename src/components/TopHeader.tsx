import { Bookmark, Download, EyeOff, Share2 } from 'lucide-react';
import type { HorizonType } from '../types/sunset';

interface TopHeaderProps {
  name: string;
  horizonType: HorizonType;
  onSave: () => void;
  onShare: () => void;
  onDownload: () => void;
  onHideHud: () => void;
}

export function TopHeader({
  name,
  horizonType,
  onSave,
  onShare,
  onDownload,
  onHideHud,
}: TopHeaderProps) {
  return (
    <header className="absolute top-0 left-0 right-0 p-4 sm:p-6 flex items-start justify-between pointer-events-none z-20">
      <div className="pointer-events-auto">
        <h1 className="text-2xl sm:text-3xl font-light tracking-tight text-white drop-shadow-md">
          {name}
        </h1>
        <p className="text-xs text-white/65 mt-0.5 flex items-center gap-2">
          <span className="capitalize">{horizonType} Horizon</span>
        </p>
      </div>

      {/* Top Right Action Pills */}
      <div className="flex items-center gap-2 pointer-events-auto">
        <button
          onClick={onSave}
          title="Save Sunset to Collection"
          className="flex items-center gap-2 px-3.5 py-2.5 rounded-full bg-black/40 hover:bg-black/60 backdrop-blur-md border border-white/15 text-xs font-medium text-white/90 transition active:scale-95 cursor-pointer"
        >
          <Bookmark className="w-4 h-4" />
          <span className="hidden sm:inline">Save</span>
        </button>
        <button
          onClick={onShare}
          title="Copy Shareable Link (Includes Manual Edits)"
          className="flex items-center gap-2 px-3.5 py-2.5 rounded-full bg-black/40 hover:bg-black/60 backdrop-blur-md border border-white/15 text-xs font-medium text-white/90 transition active:scale-95 cursor-pointer"
        >
          <Share2 className="w-4 h-4" />
          <span className="hidden sm:inline">Share</span>
        </button>
        <button
          onClick={onDownload}
          title="Download 2K Wallpaper"
          className="flex items-center gap-2 px-3.5 py-2.5 rounded-full bg-black/40 hover:bg-black/60 backdrop-blur-md border border-white/15 text-xs font-medium text-white/90 transition active:scale-95 cursor-pointer"
        >
          <Download className="w-4 h-4" />
          <span className="hidden sm:inline">Export 2K</span>
        </button>
        <button
          onClick={onHideHud}
          title="Hide Interface"
          className="p-2.5 rounded-full bg-black/40 hover:bg-black/60 backdrop-blur-md border border-white/15 text-white/90 transition active:scale-95 cursor-pointer"
        >
          <EyeOff className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
}
