import React, { useEffect, useMemo, useState } from 'react';
import { useI18n } from '../contexts/I18nContext';
import { dashboardService } from '../services/api';

const extractApiData = (payload: any) => payload?.data || {};

export function HousekeepingCard() {
  const { t } = useI18n();
  const [status, setStatus] = useState<any>(null);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    let isMounted = true;

    const loadHousekeepingSnapshot = async () => {
      try {
        setErrorMsg('');
        const payload = await dashboardService.getHousekeepingStatus() as any;
        if (!isMounted) return;
        setStatus(extractApiData(payload));
      } catch (error: any) {
        console.error('Could not load housekeeping snapshot', error);
        setErrorMsg(error.message || error.error || 'Could not load housekeeping status.');
        if (isMounted) {
          setStatus(null);
        }
      }
    };

    loadHousekeepingSnapshot();

    return () => {
      isMounted = false;
    };
  }, []);

  const snapshot = useMemo(() => {
    return {
      readyPercent: Number(status?.readyPercent || 0),
      message: status?.message || 'Loading live housekeeping status from the database.',
      availableRooms: Number(status?.availableRooms || 0),
      totalRooms: Number(status?.totalRooms || 0),
    };
  }, [status]);

  return (
    <div className="bg-surface-container-highest p-12 border border-outline-variant/10">
      <div className="flex justify-between items-start mb-8">
        <div>
          <span className="text-primary text-[10px] uppercase tracking-widest block mb-1">{t('serviceStatus')}</span>
          <h4 className="text-3xl font-serif font-bold text-on-surface">{t('housekeeping')}</h4>
        </div>
        <div className="text-right">
          <p className="text-3xl font-serif font-bold text-primary">{snapshot.readyPercent}%</p>
          <p className="text-[10px] uppercase tracking-widest text-outline">{t('readyForCheckIn')}</p>
        </div>
      </div>
      <div className="w-full h-1 bg-white/50 relative overflow-hidden">
        <div className="absolute inset-y-0 left-0 bg-primary" style={{ width: `${snapshot.readyPercent}%` }}></div>
      </div>
      <p className="mt-6 text-xs text-outline leading-relaxed">
        {errorMsg || snapshot.message}
      </p>
      {snapshot.totalRooms > 0 && (
        <p className="mt-2 text-[10px] uppercase tracking-widest text-outline">
          {snapshot.availableRooms} / {snapshot.totalRooms} {t('roomsAvailable')}
        </p>
      )}
    </div>
  );
}
