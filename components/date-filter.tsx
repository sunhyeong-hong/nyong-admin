'use client';

import { useState } from 'react';

function getToday() {
  return new Date().toLocaleDateString('sv-SE'); // YYYY-MM-DD (local timezone)
}

function getWeekStart() {
  const d = new Date();
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1); // Monday
  d.setDate(diff);
  return d.toLocaleDateString('sv-SE');
}

function getMonthStart() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
}

export interface DateRange {
  from: string;
  to: string;
}

interface DateFilterProps {
  from: string;
  to: string;
  onChange: (from: string, to: string) => void;
}

const PRESETS = [
  { label: '오늘', getRange: (): DateRange => ({ from: getToday(), to: getToday() }) },
  { label: '이번 주', getRange: (): DateRange => ({ from: getWeekStart(), to: getToday() }) },
  { label: '이번 달', getRange: (): DateRange => ({ from: getMonthStart(), to: getToday() }) },
  { label: '전체', getRange: (): DateRange => ({ from: '', to: '' }) },
];

function getInitialPreset(from: string, to: string) {
  return PRESETS.find((p) => {
    const range = p.getRange();
    return range.from === from && range.to === to;
  })?.label ?? '';
}

export function DateFilter({ from, to, onChange }: DateFilterProps) {
  const today = getToday();
  const [activeLabel, setActiveLabel] = useState(() => getInitialPreset(from, to));

  const handlePresetClick = (preset: typeof PRESETS[number]) => {
    const range = preset.getRange();
    setActiveLabel(preset.label);
    onChange(range.from, range.to);
  };

  const handleInputChange = (newFrom: string, newTo: string) => {
    setActiveLabel('');
    onChange(newFrom, newTo);
  };

  return (
    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 flex-wrap">
      <div className="flex gap-2">
        {PRESETS.map((preset) => (
          <button
            key={preset.label}
            onClick={() => handlePresetClick(preset)}
            className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
              activeLabel === preset.label
                ? 'bg-pink-600 text-white'
                : 'bg-white border text-gray-600 hover:bg-gray-50'
            }`}
          >
            {preset.label}
          </button>
        ))}
      </div>
      <div className="flex items-center gap-1.5">
        <input
          type="date"
          value={from}
          max={today}
          onChange={(e) => handleInputChange(e.target.value, to)}
          className="border rounded-md px-2 py-1.5 text-sm flex-1 sm:flex-none"
        />
        <span className="text-gray-400 text-sm">~</span>
        <input
          type="date"
          value={to}
          min={from || undefined}
          max={today}
          onChange={(e) => handleInputChange(from, e.target.value)}
          className="border rounded-md px-2 py-1.5 text-sm flex-1 sm:flex-none"
        />
      </div>
    </div>
  );
}

// KST 날짜 문자열(YYYY-MM-DD)을 UTC ISO 범위로 변환
export function toUtcRange(from: string, to: string) {
  return {
    fromUtc: from ? new Date(`${from}T00:00:00+09:00`).toISOString() : null,
    toUtc: to ? new Date(`${to}T23:59:59+09:00`).toISOString() : null,
  };
}
