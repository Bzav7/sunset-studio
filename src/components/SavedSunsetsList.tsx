import { Trash2 } from 'lucide-react';
import type { SavedSunsetItem } from '../types/sunset';

interface SavedSunsetsListProps {
  items: SavedSunsetItem[];
  onLoad: (item: SavedSunsetItem) => void;
  onDelete: (id: string) => void;
}

export function SavedSunsetsList({ items, onLoad, onDelete }: SavedSunsetsListProps) {
  if (items.length === 0) return null;

  return (
    <div className="pt-3 border-t border-white/10">
      <div className="flex items-center justify-between mb-2">
        <span className="text-[11px] uppercase tracking-wider text-white/55">
          Saved Sunsets ({items.length})
        </span>
      </div>
      <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
        {items.map((item) => (
          <div
            key={item.id}
            className="group flex items-center justify-between gap-2 p-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 transition"
          >
            <button
              onClick={() => onLoad(item)}
              className="flex items-center gap-2.5 flex-1 min-w-0 text-left cursor-pointer"
            >
              <span
                className="w-6 h-6 rounded-lg shrink-0 border border-white/20 shadow-inner"
                style={{
                  background: `linear-gradient(180deg, ${item.config.palette.zenith} 0%, ${item.config.palette.lowerMid} 55%, ${item.config.palette.horizon} 100%)`,
                }}
              />
              <div className="min-w-0">
                <div className="text-xs font-medium text-white truncate">{item.name}</div>
                <div className="text-[10px] text-white/50 capitalize">
                  {item.config.horizonType}
                </div>
              </div>
            </button>
            <button
              onClick={() => onDelete(item.id)}
              title="Remove saved sunset"
              className="p-1.5 rounded-lg text-white/40 hover:text-rose-400 hover:bg-white/5 transition cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
