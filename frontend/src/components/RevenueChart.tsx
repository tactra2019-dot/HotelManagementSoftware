import { RevenueThisWeekChart } from './RevenueThisWeekChart';
import { useI18n } from '../contexts/I18nContext';

interface RevenueData {
  name: string;
  date?: string;
  revenue: number;
  isFuture?: boolean;
}

interface RevenueChartProps {
  data: RevenueData[];
  highestDay: string;
  totalWeek: string;
}

export function RevenueChart({ data, highestDay, totalWeek }: RevenueChartProps) {
  const { t } = useI18n();

  return (
    <div className="bg-surface-container-lowest p-8 shadow-sm">
      <div className="mb-8">
        <span className="text-primary text-[10px] uppercase tracking-widest block mb-1">{t('weeklyPerformance')}</span>
        <h3 className="text-2xl font-serif font-semibold">{t('revenueThisWeek')}</h3>
      </div>
      
      <RevenueThisWeekChart data={data} compact variant="gold" />

      <div className="mt-8 pt-8 border-t border-outline-variant/20 flex justify-between">
        <div>
          <p className="text-[10px] uppercase tracking-widest text-outline">{t('highestDay')}</p>
          <p className="text-xl font-serif font-semibold text-on-surface">{highestDay}</p>
        </div>
        <div className="text-right">
          <p className="text-[10px] uppercase tracking-widest text-outline">{t('totalWeek')}</p>
          <p className="text-xl font-serif font-semibold text-primary">{totalWeek}</p>
        </div>
      </div>
    </div>
  );
}
