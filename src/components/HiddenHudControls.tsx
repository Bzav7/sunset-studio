import { Eye } from 'lucide-react';

interface HiddenHudControlsProps {
  idleHidden: boolean;
  onShowHud: () => void;
}

export function HiddenHudControls({ idleHidden, onShowHud }: HiddenHudControlsProps) {
  return (
    <div
      className={`absolute top-4 right-4 sm:top-6 sm:right-6 z-30 flex items-center gap-2.5 transition-opacity duration-500 ${
        idleHidden ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div className="pointer-events-none px-3.5 py-2 rounded-full bg-black/45 backdrop-blur-md border border-white/15 text-xs font-medium text-white/95 tracking-wide shadow-2xl whitespace-nowrap">
        Click the sky to randomize · Drag the sun to move.
      </div>
      <button
        onClick={onShowHud}
        title="Show Interface"
        className="p-2.5 rounded-full bg-black/40 hover:bg-black/60 backdrop-blur-md border border-white/15 text-white/90 transition active:scale-95 cursor-pointer shrink-0"
      >
        <Eye className="w-4 h-4" />
      </button>
    </div>
  );
}
