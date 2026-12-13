import type React from 'react';

interface RangeSliderProps {
  label: string;
  icon?: React.ReactNode;
  valueLabel: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (value: number) => void;
}

export function RangeSlider({
  label,
  icon,
  valueLabel,
  min,
  max,
  step,
  value,
  onChange,
}: RangeSliderProps) {
  return (
    <div>
      <div className="flex justify-between text-xs mb-1.5">
        <span className={icon ? 'text-white/75 flex items-center gap-1.5' : 'text-white/75'}>
          {icon}
          {icon ? ` ${label}` : label}
        </span>
        <span className="text-white/50 font-mono">{valueLabel}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="w-full accent-amber-400 cursor-pointer"
      />
    </div>
  );
}
