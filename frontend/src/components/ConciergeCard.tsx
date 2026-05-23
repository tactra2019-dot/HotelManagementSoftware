import React, { useEffect, useState } from 'react';
import { ConciergeBell } from 'lucide-react';
import { useI18n } from '../contexts/I18nContext';
import { dashboardService } from '../services/api';

const extractApiData = (payload: any) => (
  payload && typeof payload === 'object' && 'data' in payload ? payload.data : payload ?? null
);

const formatType = (value?: string) => String(value || 'Service').replace(/_/g, ' ');

export function ConciergeCard() {
  const { t } = useI18n();
  const [priorityRequest, setPriorityRequest] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const loadPriorityRequest = async () => {
    try {
      setIsLoading(true);
      setErrorMsg('');
      const payload = await dashboardService.getConciergePriority() as any;
      setPriorityRequest(extractApiData(payload));
    } catch (error: any) {
      console.error('Could not load concierge request', error);
      setErrorMsg(error.message || error.error || 'Could not load concierge priority.');
      setPriorityRequest(null);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadPriorityRequest();
  }, []);

  const handleAssign = async () => {
    if (!priorityRequest?.RequestID) return;
    try {
      setIsSaving(true);
      await dashboardService.assignConciergePriority(priorityRequest.RequestID);
      await loadPriorityRequest();
    } catch (error: any) {
      console.error('Could not assign concierge request', error);
      setErrorMsg(error.message || error.error || 'Could not assign concierge priority.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDismiss = async () => {
    if (!priorityRequest?.RequestID) return;
    try {
      setIsSaving(true);
      await dashboardService.dismissConciergePriority(priorityRequest.RequestID);
      await loadPriorityRequest();
    } catch (error: any) {
      console.error('Could not dismiss concierge request', error);
      setErrorMsg(error.message || error.error || 'Could not dismiss concierge priority.');
    } finally {
      setIsSaving(false);
    }
  };

  const roomNumber = priorityRequest?.Room?.RoomNumber || priorityRequest?.RoomID || 'N/A';
  const guestName = priorityRequest?.Guest?.FullName;
  const requestText = priorityRequest
    ? `${formatType(priorityRequest.Type)} requested for Room ${roomNumber}${guestName ? ` by ${guestName}` : ''}.`
    : isLoading ? 'Loading concierge priority...' : 'No active concierge service requests.';

  return (
    <div className="bg-inverse-surface text-inverse-on-surface p-12 relative overflow-hidden">
      <div className="relative z-10">
        <span className="text-primary-container text-[10px] uppercase tracking-[0.3em] block mb-4">{t('concierge')}</span>
        <h4 className="text-3xl font-serif font-bold mb-6 max-w-xs leading-tight">
          {requestText}
        </h4>
        {errorMsg && (
          <p className="mb-4 text-xs text-red-200 font-medium">{errorMsg}</p>
        )}
        <div className="flex items-center space-x-4">
          <button
            onClick={handleAssign}
            disabled={!priorityRequest || isSaving}
            className="bg-gold-gradient px-6 py-2 text-on-primary uppercase tracking-widest text-xs font-bold hover:opacity-90 transition-opacity disabled:opacity-50"
          >
            {isSaving ? 'Updating...' : 'Assign Now'}
          </button>
          <button
            onClick={handleDismiss}
            disabled={!priorityRequest || isSaving}
            className="text-white text-xs uppercase tracking-widest border-b border-white/20 hover:border-white transition-all disabled:opacity-50"
          >
            Dismiss
          </button>
        </div>
      </div>
      <div className="absolute -right-12 -bottom-12 opacity-10">
        <ConciergeBell size={200} />
      </div>
    </div>
  );
}
