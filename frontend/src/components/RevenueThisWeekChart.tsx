import { useSettings } from '../contexts/SettingsContext';
import { formatCurrency } from '../utils/currency';

const WEEK_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export interface RevenueThisWeekPoint {
  day?: string;
  name?: string;
  date?: string;
  revenue: number;
  isFuture?: boolean;
}

interface RevenueThisWeekChartProps {
  data: RevenueThisWeekPoint[];
  compact?: boolean;
  variant?: 'gold' | 'navy';
}

const normalizeDay = (value?: string) => String(value || '').slice(0, 3);

export function RevenueThisWeekChart({
  data,
  compact = false,
  variant = 'gold',
}: RevenueThisWeekChartProps) {
  const { baseCurrency } = useSettings();
  const series = WEEK_DAYS.map((day) => {
    const match = data.find((point) => normalizeDay(point.day || point.name) === day);

    return {
      label: day,
      date: match?.date || '',
      revenue: Number(match?.revenue || 0),
      isFuture: Boolean(match?.isFuture),
    };
  });

  const nonFutureDays = series.filter((point) => !point.isFuture);
  const maxRevenue = Math.max(0, ...nonFutureDays.map((point) => point.revenue));
  const scaleMax = maxRevenue > 0 ? maxRevenue * 1.15 : 0;
  const hasRevenue = nonFutureDays.some((point) => point.revenue > 0);
  const currentDayIndex = series.reduce((latestIndex, point, index) => (
    point.isFuture ? latestIndex : index
  ), -1);

  const barColor = variant === 'gold' ? '#d4af37' : '#1e293b';
  const activeBarColor = variant === 'gold' ? '#735c00' : '#0f172a';
  const markerColor = variant === 'gold' ? '#d8ccb0' : '#cbd5e1';
  const chartLeftClass = compact ? 'left-2' : 'left-14';
  const chartRightClass = compact ? 'right-2' : 'right-4';
  const chartTopClass = compact ? 'top-1' : 'top-4';
  const chartBottomClass = compact ? 'bottom-9' : 'bottom-12';
  const gapClass = compact ? 'gap-3' : 'gap-5';
  const barWidthClass = compact ? 'w-7 max-w-[30px]' : 'w-9 max-w-[44px]';
  const baselineWidthClass = compact ? 'w-5' : 'w-7';
  const yAxisLabels = hasRevenue
    ? [scaleMax, scaleMax * 0.75, scaleMax * 0.5, scaleMax * 0.25, 0]
    : [0];

  return (
    <div className={`relative w-full overflow-visible ${compact ? 'h-[260px]' : 'h-[360px]'}`}>
      {!compact && (
        <div className="absolute bottom-12 left-0 top-4 w-12 overflow-visible">
          {yAxisLabels.map((value, index) => (
            <span
              key={`${value}-${index}`}
              className="absolute right-3 -translate-y-1/2 text-[10px] font-medium text-outline"
              style={{ top: hasRevenue ? `${index * 25}%` : '100%' }}
            >
              {formatCurrency(value, baseCurrency)}
            </span>
          ))}
        </div>
      )}

      <div className={`absolute ${chartLeftClass} ${chartRightClass} ${chartTopClass} ${chartBottomClass}`}>
        <div className="absolute inset-0">
          {[0, 25, 50, 75, 100].map((position) => (
            <div
              key={position}
              className={`absolute left-0 right-0 ${compact ? 'border-t border-outline-variant/10' : 'border-t border-outline-variant/20'}`}
              style={{ top: `${position}%` }}
            />
          ))}
        </div>

        <div className={`relative grid h-full grid-cols-7 items-end ${gapClass}`}>
          {series.map((point, index) => {
            const isActualBar = !point.isFuture && point.revenue > 0 && scaleMax > 0;
            const heightPercent = isActualBar ? Math.max(4, (point.revenue / scaleMax) * 100) : 0;
            const isCurrentDay = index === currentDayIndex;

            return (
              <div key={point.label} className="group relative flex h-full min-w-0 items-end justify-center">
                {isActualBar ? (
                  <div
                    className={`${barWidthClass} rounded-t-[5px] shadow-sm transition-[height,background-color] duration-300`}
                    style={{
                      height: `${heightPercent}%`,
                      backgroundColor: isCurrentDay ? activeBarColor : barColor,
                    }}
                  />
                ) : (
                  <div
                    className={`${baselineWidthClass} mb-0 h-[3px] rounded-full`}
                    style={{ backgroundColor: markerColor, opacity: point.isFuture ? 0.55 : 0.8 }}
                  />
                )}

                <div className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-3 hidden -translate-x-1/2 whitespace-nowrap rounded-sm bg-slate-950 px-3 py-2 text-xs font-medium text-white shadow-lg group-hover:block">
                  <div className="font-serif text-sm">{point.label}{point.date ? `, ${point.date}` : ''}</div>
                  <div className="mt-1 text-[11px] uppercase tracking-widest text-slate-300">
                    {point.isFuture ? 'Future day' : formatCurrency(point.revenue, baseCurrency)}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {!hasRevenue && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center px-4 text-center text-xs font-medium uppercase tracking-widest text-outline">
            No revenue recorded this week.
          </div>
        )}
      </div>

      <div className={`absolute bottom-0 ${chartLeftClass} ${chartRightClass} grid grid-cols-7 ${gapClass}`}>
        {series.map((point) => (
          <div key={point.label} className="min-w-0 text-center text-[11px] font-semibold uppercase tracking-normal text-outline">
            {point.label}
          </div>
        ))}
      </div>
    </div>
  );
}
