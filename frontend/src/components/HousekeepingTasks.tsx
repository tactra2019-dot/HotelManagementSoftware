import React, { useEffect, useMemo, useState } from 'react';
import {
  Brush,
  Wrench,
  Filter,
  ChevronDown,
  User,
  CheckCircle2,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useI18n } from '../contexts/I18nContext';
import { serviceRequestService } from '../services/api';

type TaskStatus = 'Cleaning' | 'Maintenance';
type RoomType = 'Standard' | 'Superior' | 'Deluxe' | 'Suite' | 'Penthouse';

interface HousekeepingTask {
  id: string;
  roomNumber: string;
  roomType: string;
  status: TaskStatus;
  assignedTo: string;
  label?: string;
}

const STAFF_MEMBERS = [
  'Unassigned',
  'Lan Nguyen',
  'Nam Tran',
  'Mai Le',
  'Hung Pham',
  'Cuc Hoang',
  'Duc Vu',
];

const extractApiData = (payload: any) => {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  return [];
};

const mapRequestToTask = (request: any): HousekeepingTask => ({
  id: String(request.RequestID),
  roomNumber: request.Room?.RoomNumber || `${request.RoomID}`,
  roomType: request.Room?.RoomType?.TypeName || 'Standard',
  status: String(request.Type || '').toUpperCase().includes('MAINTENANCE') ? 'Maintenance' : 'Cleaning',
  assignedTo: request.AssignedTo || 'Unassigned',
  label: String(request.Type || '').replace(/_/g, ' '),
});

export function HousekeepingTasks() {
  const { t } = useI18n();
  const [tasks, setTasks] = useState<HousekeepingTask[]>([]);
  const [statusFilter, setStatusFilter] = useState<TaskStatus | 'All'>('All');
  const [typeFilter, setTypeFilter] = useState<RoomType | 'All'>('All');
  const [errorMsg, setErrorMsg] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  const loadTasks = async () => {
    try {
      setIsLoading(true);
      setErrorMsg('');
      const payload = await serviceRequestService.getHousekeepingRequests() as any;
      setTasks(extractApiData(payload).map(mapRequestToTask));
    } catch (error: any) {
      console.error('Could not load housekeeping requests', error);
      setErrorMsg(error.message || error.error || 'Could not load housekeeping tasks from the database.');
      setTasks([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadTasks();
  }, []);

  const filteredTasks = useMemo(() => {
    return tasks.filter(task => {
      const matchesStatus = statusFilter === 'All' || task.status === statusFilter;
      const matchesType = typeFilter === 'All' || task.roomType === typeFilter;
      return matchesStatus && matchesType;
    });
  }, [tasks, statusFilter, typeFilter]);

  const stats = useMemo(() => {
    return {
      toClean: tasks.filter(t => t.status === 'Cleaning').length,
      inMaintenance: tasks.filter(t => t.status === 'Maintenance').length,
    };
  }, [tasks]);

  const handleAssign = async (taskId: string, staff: string) => {
    setErrorMsg('');
    try {
      const payload = await serviceRequestService.updateRequest(taskId, { assignedTo: staff === 'Unassigned' ? null : staff }) as any;
      const updatedTask = mapRequestToTask(payload?.data || payload);
      setTasks(prev => prev.map(t => t.id === taskId ? updatedTask : t));
    } catch (error: any) {
      console.error('Could not assign housekeeping task', error);
      setErrorMsg(error.message || error.error || 'Could not assign task in the database.');
      await loadTasks();
    }
  };

  const handleComplete = async (taskId: string) => {
    try {
      await serviceRequestService.completeRequest(taskId);
      await loadTasks();
    } catch (error: any) {
      console.error('Could not complete service request', error);
      setErrorMsg(error.message || error.error || 'Could not update task in the database.');
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <span className="text-primary text-xs uppercase tracking-widest block mb-2">{t('serviceManagement')}</span>
        <h2 className="text-4xl font-serif font-bold text-on-surface">{t('housekeeping')}</h2>
      </div>

      {errorMsg && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-5 py-3 rounded-xl text-sm font-bold">
          {errorMsg}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-surface-container-lowest p-6 shadow-sm border border-outline-variant/10 flex items-center gap-6">
          <div className="w-14 h-14 rounded-full bg-amber-50 flex items-center justify-center text-amber-600">
            <Brush size={28} />
          </div>
          <div>
            <p className="text-3xl font-serif font-bold text-on-surface">{stats.toClean}</p>
            <p className="text-xs uppercase tracking-widest text-outline">{t('roomsToClean')}</p>
          </div>
        </div>

        <div className="bg-surface-container-lowest p-6 shadow-sm border border-outline-variant/10 flex items-center gap-6">
          <div className="w-14 h-14 rounded-full bg-slate-100 flex items-center justify-center text-slate-600">
            <Wrench size={28} />
          </div>
          <div>
            <p className="text-3xl font-serif font-bold text-on-surface">{stats.inMaintenance}</p>
            <p className="text-xs uppercase tracking-widest text-outline">{t('inMaintenance')}</p>
          </div>
        </div>
      </div>

      <div className="bg-surface-container-lowest p-6 shadow-sm flex flex-wrap items-center gap-6 border border-outline-variant/10">
        <div className="flex items-center gap-2 text-outline">
          <Filter size={18} />
          <span className="text-xs uppercase tracking-widest font-bold">{t('filters')}</span>
        </div>

        <div className="flex items-center gap-4">
          <div className="relative">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              className="appearance-none pl-4 pr-10 py-2 bg-surface-container-low border-none focus:ring-1 focus:ring-primary/20 rounded-sm text-sm font-medium cursor-pointer"
            >
              <option value="All">{t('allStatus')}</option>
              <option value="Cleaning">{t('cleaning')}</option>
              <option value="Maintenance">{t('maintenance')}</option>
            </select>
            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-outline w-4 h-4 pointer-events-none" />
          </div>

          <div className="relative">
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as any)}
              className="appearance-none pl-4 pr-10 py-2 bg-surface-container-low border-none focus:ring-1 focus:ring-primary/20 rounded-sm text-sm font-medium cursor-pointer"
            >
              <option value="All">{t('allRoomTypes')}</option>
              <option value="Standard">{t('standard')}</option>
              <option value="Superior">Superior</option>
              <option value="Deluxe">Deluxe</option>
              <option value="Suite">Suite</option>
              <option value="Penthouse">Penthouse</option>
            </select>
            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-outline w-4 h-4 pointer-events-none" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {isLoading ? (
          <div className="col-span-full text-center py-20 bg-surface-container-low rounded-xl border-2 border-dashed border-outline-variant/30">
            <p className="text-outline font-serif text-xl italic">{t('loadingHousekeepingTasks')}</p>
          </div>
        ) : filteredTasks.map((task) => (
          <div key={task.id} className="bg-surface-container-lowest rounded-xl shadow-sm border border-outline-variant/10 overflow-hidden flex flex-col hover:shadow-md transition-shadow">
            <div className="p-6 flex-1 space-y-4">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="text-2xl font-serif font-bold text-on-surface">{t('room')} {task.roomNumber}</h3>
                  <p className="text-primary text-[10px] uppercase tracking-widest font-bold">{task.roomType}</p>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <span className={cn(
                    'px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-tighter',
                    task.status === 'Cleaning' ? 'bg-amber-100 text-amber-700' : 'bg-slate-100 text-slate-600'
                  )}>
                    {task.status === 'Cleaning' ? t('cleaning') : task.status === 'Maintenance' ? t('maintenance') : task.status}
                  </span>
                  {task.label && (
                    <span className="text-xs font-bold px-2 py-0.5 rounded bg-blue-100 text-blue-700 uppercase tracking-tight">{task.label}</span>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] uppercase tracking-widest text-outline font-bold block">{t('assignedTo')}</label>
                <div className="relative">
                  <select
                    value={task.assignedTo}
                    onChange={(e) => handleAssign(task.id, e.target.value)}
                    className="w-full appearance-none pl-9 pr-10 py-2 bg-surface-container-low border-none focus:ring-1 focus:ring-primary/20 rounded-sm text-sm font-medium cursor-pointer"
                  >
                    {STAFF_MEMBERS.map(staff => (
                      <option key={staff} value={staff}>{staff}</option>
                    ))}
                  </select>
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 text-outline w-4 h-4 pointer-events-none" />
                  <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-outline w-4 h-4 pointer-events-none" />
                </div>
              </div>
            </div>

            <button
              onClick={() => handleComplete(task.id)}
              className="w-full py-4 bg-inverse-surface text-inverse-on-surface text-[10px] uppercase tracking-widest font-bold hover:bg-on-surface transition-colors flex items-center justify-center gap-2"
            >
              <CheckCircle2 size={16} className="text-primary-container" />
              {t('markCleanAvailable')}
            </button>
          </div>
        ))}
      </div>

      {!isLoading && filteredTasks.length === 0 && (
        <div className="text-center py-20 bg-surface-container-low rounded-xl border-2 border-dashed border-outline-variant/30">
          <p className="text-outline font-serif text-xl italic">{t('noPendingTasks')}</p>
        </div>
      )}
    </div>
  );
}
