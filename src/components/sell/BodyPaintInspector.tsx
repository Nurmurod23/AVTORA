import React from 'react';
import { RotateCcw } from 'lucide-react';
import { BODY_INSPECTION_ZONES } from '../../data/sellOptions';
import type { BodyZoneStatus, PaintCondition, PaintInspectionMap } from '../../types/car';
import { formatPaintSummary } from '../../utils/sellHelpers';

interface BodyPaintInspectorProps {
  paintCondition: PaintCondition;
  paintDetails: PaintInspectionMap;
  onChangeCondition: (condition: PaintCondition) => void;
  onChangeDetails: (details: PaintInspectionMap) => void;
}

const STATUS_META: Record<
  BodyZoneStatus,
  { label: string; buttonClass: string; fillHex: string; textClass: string }
> = {
  clean: {
    label: 'Toza',
    buttonClass:
      'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-emerald-400',
    fillHex: '#10B981',
    textClass: 'text-emerald-700 dark:text-emerald-400',
  },
  painted: {
    label: 'Kraskalangan',
    buttonClass:
      'border-amber-400 dark:border-amber-600 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200',
    fillHex: '#F59E0B',
    textClass: 'text-amber-700 dark:text-amber-400',
  },
  replaced: {
    label: 'Almashtirilgan',
    buttonClass:
      'border-red-400 dark:border-red-700 bg-red-50 dark:bg-red-950/40 text-red-900 dark:text-red-200',
    fillHex: '#EF4444',
    textClass: 'text-red-600 dark:text-red-400',
  },
};

const NEXT_STATUS: Record<BodyZoneStatus, BodyZoneStatus> = {
  clean: 'painted',
  painted: 'replaced',
  replaced: 'clean',
};

export function BodyPaintInspector({
  paintCondition,
  paintDetails,
  onChangeCondition,
  onChangeDetails,
}: BodyPaintInspectorProps) {
  const summary = formatPaintSummary(paintCondition, paintDetails);

  const cycleZone = (zoneId: string) => {
    const current: BodyZoneStatus = paintDetails[zoneId] || 'clean';
    const nextStatus = NEXT_STATUS[current];
    const nextMap: PaintInspectionMap = { ...paintDetails, [zoneId]: nextStatus };

    const affectedCount = Object.values(nextMap).filter((v) => v !== 'clean').length;
    if (affectedCount === 0) {
      onChangeCondition("Toza (bo'yalmagan)");
    } else if (affectedCount >= 7) {
      onChangeCondition("To'liq bo'yalgan");
    } else {
      onChangeCondition("Qisman bo'yalgan (kosmetik)");
    }
    onChangeDetails(nextMap);
  };

  const resetAllClean = () => {
    onChangeDetails({});
    onChangeCondition("Toza (bo'yalmagan)");
  };

  const getFill = (zoneId: string) => {
    const s = paintDetails[zoneId] || 'clean';
    if (s === 'clean') return 'rgba(16, 185, 129, 0.22)';
    if (s === 'painted') return 'rgba(245, 158, 11, 0.55)';
    return 'rgba(239, 68, 68, 0.55)';
  };

  const getStroke = (zoneId: string) => {
    const s = paintDetails[zoneId] || 'clean';
    return STATUS_META[s].fillHex;
  };

  return (
    <div className="space-y-4 border-t border-slate-100 dark:border-slate-800 pt-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            Kuzov va bo&apos;yoq xaritasi (ixtiyoriy detallashtirish)
          </h3>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Xaridor ishonchi uchun qismlarni bosing: Toza → Kraskalangan → Almashtirilgan.
          </p>
        </div>

        {(summary.paintedZones.length > 0 || summary.replacedZones.length > 0) && (
          <button
            type="button"
            onClick={resetAllClean}
            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Hammasini toza qilish
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
        {/* Top-down schematic */}
        <div className="md:col-span-4 flex flex-col items-center justify-center rounded-xl bg-slate-50 dark:bg-slate-800/40 p-4">
          <svg
            viewBox="0 0 180 260"
            className="h-52 w-36 select-none"
            aria-label="Avtomobil kuzov bo'yoq sxemasi"
          >
            {/* Front bumper */}
            <path
              d="M42 18 Q90 6 138 18 L134 32 L46 32 Z"
              fill={getFill('front_bumper')}
              stroke={getStroke('front_bumper')}
              strokeWidth="2"
              className="cursor-pointer transition-colors"
              onClick={() => cycleZone('front_bumper')}
            />
            {/* Hood */}
            <path
              d="M46 35 L134 35 L138 82 L42 82 Z"
              fill={getFill('hood')}
              stroke={getStroke('hood')}
              strokeWidth="2"
              className="cursor-pointer transition-colors"
              onClick={() => cycleZone('hood')}
            />
            {/* Left front fender */}
            <path
              d="M24 38 L42 35 L42 84 L24 84 Z"
              fill={getFill('left_front_fender')}
              stroke={getStroke('left_front_fender')}
              strokeWidth="2"
              className="cursor-pointer transition-colors"
              onClick={() => cycleZone('left_front_fender')}
            />
            {/* Right front fender */}
            <path
              d="M138 35 L156 38 L156 84 L138 84 Z"
              fill={getFill('right_front_fender')}
              stroke={getStroke('right_front_fender')}
              strokeWidth="2"
              className="cursor-pointer transition-colors"
              onClick={() => cycleZone('right_front_fender')}
            />
            {/* Left doors */}
            <path
              d="M24 88 L45 88 L45 178 L24 178 Z"
              fill={getFill('left_doors')}
              stroke={getStroke('left_doors')}
              strokeWidth="2"
              className="cursor-pointer transition-colors"
              onClick={() => cycleZone('left_doors')}
            />
            {/* Right doors */}
            <path
              d="M135 88 L156 88 L156 178 L135 178 Z"
              fill={getFill('right_doors')}
              stroke={getStroke('right_doors')}
              strokeWidth="2"
              className="cursor-pointer transition-colors"
              onClick={() => cycleZone('right_doors')}
            />
            {/* Windshield + Roof + Rear window */}
            <rect
              x="50"
              y="98"
              width="80"
              height="68"
              rx="10"
              fill={getFill('roof')}
              stroke={getStroke('roof')}
              strokeWidth="2"
              className="cursor-pointer transition-colors"
              onClick={() => cycleZone('roof')}
            />
            {/* Left rear fender */}
            <path
              d="M24 182 L45 182 L45 224 L24 220 Z"
              fill={getFill('left_rear_fender')}
              stroke={getStroke('left_rear_fender')}
              strokeWidth="2"
              className="cursor-pointer transition-colors"
              onClick={() => cycleZone('left_rear_fender')}
            />
            {/* Right rear fender */}
            <path
              d="M135 182 L156 182 L156 220 L135 224 Z"
              fill={getFill('right_rear_fender')}
              stroke={getStroke('right_rear_fender')}
              strokeWidth="2"
              className="cursor-pointer transition-colors"
              onClick={() => cycleZone('right_rear_fender')}
            />
            {/* Trunk & rear bumper */}
            <path
              d="M48 184 L132 184 L136 234 Q90 246 44 234 Z"
              fill={getFill('trunk')}
              stroke={getStroke('trunk')}
              strokeWidth="2"
              className="cursor-pointer transition-colors"
              onClick={() => cycleZone('trunk')}
            />
          </svg>
          <div className="mt-2 flex items-center gap-3 text-[11px] font-medium text-slate-600 dark:text-slate-400">
            <span className="text-emerald-700 dark:text-emerald-400">● Toza</span>
            <span className="text-amber-700 dark:text-amber-400">● Kraska</span>
            <span className="text-red-600 dark:text-red-400">● Almashtirilgan</span>
          </div>
        </div>

        {/* Accessible Zone Buttons */}
        <div className="md:col-span-8 grid grid-cols-2 gap-2">
          {BODY_INSPECTION_ZONES.map((zone) => {
            const status: BodyZoneStatus = paintDetails[zone.id] || 'clean';
            const meta = STATUS_META[status];
            return (
              <button
                key={zone.id}
                type="button"
                onClick={() => cycleZone(zone.id)}
                className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left text-xs transition-colors cursor-pointer ${meta.buttonClass}`}
              >
                <span className="font-semibold truncate">{zone.label}</span>
                <span className={`font-bold shrink-0 ${meta.textClass}`}>{meta.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <p className="text-xs text-slate-600 dark:text-slate-400">
        Xulosa: <span className="font-semibold text-slate-900 dark:text-white">{summary.summaryText}</span>{' '}
        <span className="tabular-nums">({summary.cleanCount}/10 qism toza)</span>
      </p>
    </div>
  );
}
