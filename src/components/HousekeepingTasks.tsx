import React, { useState, useMemo } from 'react';
import { 
  Brush, 
  Wrench, 
  Filter, 
  ChevronDown, 
  User, 
  CheckCircle2,
  Search
} from 'lucide-react';
import { cn } from '@/lib/utils';

type TaskStatus = 'Cleaning' | 'Maintenance';
type RoomType = 'Standard' | 'Superior' | 'Deluxe' | 'Suite';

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
  'Nguyễn Thị Lan',
  'Trần Văn Nam',
  'Lê Thị Mai',
  'Phạm Văn Hùng',
  'Hoàng Thị Cúc',
  'Vũ Văn Đức'
];

const INITIAL_TASKS: HousekeepingTask[] = [
  { id: 't1', roomNumber: '101', roomType: 'Standard', status: 'Cleaning', assignedTo: 'Nguyễn Thị Lan' },
  { id: 't2', roomNumber: '203', roomType: 'Superior', status: 'Maintenance', assignedTo: 'Trần Văn Nam' },
  { id: 't3', roomNumber: '305', roomType: 'Deluxe', status: 'Cleaning', assignedTo: 'Unassigned' },
  { id: 't4', roomNumber: '402', roomType: 'Suite', status: 'Cleaning', assignedTo: 'Lê Thị Mai' },
  { id: 't5', roomNumber: '105', roomType: 'Standard', status: 'Maintenance', assignedTo: 'Phạm Văn Hùng' },
  { id: 't6', roomNumber: '210', roomType: 'Superior', status: 'Cleaning', assignedTo: 'Hoàng Thị Cúc' },
  { id: 't7', roomNumber: '312', roomType: 'Deluxe', status: 'Maintenance', assignedTo: 'Unassigned' },
  { id: 't8', roomNumber: '108', roomType: 'Standard', status: 'Cleaning', assignedTo: 'Vũ Văn Đức' },
];

export function HousekeepingTasks() {
  const [tasks, setTasks] = useState<HousekeepingTask[]>(INITIAL_TASKS);
  const [statusFilter, setStatusFilter] = useState<TaskStatus | 'All'>('All');
  const [typeFilter, setTypeFilter] = useState<RoomType | 'All'>('All');

  React.useEffect(() => {
    fetch('/api/admin/service-requests')
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) {
          const newTasks: HousekeepingTask[] = data.map(req => ({
            id: `req-${req.RequestID}`,
            roomNumber: req.Room?.RoomNumber || `${req.RoomID}`,
            roomType: req.Room?.RoomType?.TypeName || 'Standard',
            status: req.Type === 'HOUSEKEEPING' ? 'Cleaning' : 'Maintenance',
            assignedTo: 'Unassigned',
            label: req.Type // custom additional info
          }));
          setTasks(prev => [...newTasks, ...prev]);
        }
      })
      .catch(console.error);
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
      inMaintenance: tasks.filter(t => t.status === 'Maintenance').length
    };
  }, [tasks]);

  const handleAssign = (taskId: string, staff: string) => {
    setTasks(prev => prev.map(t => t.id === taskId ? { ...t, assignedTo: staff } : t));
  };

  const handleComplete = (taskId: string) => {
    setTasks(prev => prev.filter(t => t.id !== taskId));
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <span className="text-primary text-xs uppercase tracking-widest block mb-2">Service Management</span>
        <h2 className="text-4xl font-serif font-bold text-on-surface">Housekeeping & Maintenance</h2>
      </div>

      {/* Summary Widgets */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-surface-container-lowest p-6 shadow-sm border border-outline-variant/10 flex items-center gap-6">
          <div className="w-14 h-14 rounded-full bg-amber-50 flex items-center justify-center text-amber-600">
            <Brush size={28} />
          </div>
          <div>
            <p className="text-3xl font-serif font-bold text-on-surface">{stats.toClean}</p>
            <p className="text-xs uppercase tracking-widest text-outline">Rooms to Clean</p>
          </div>
        </div>

        <div className="bg-surface-container-lowest p-6 shadow-sm border border-outline-variant/10 flex items-center gap-6">
          <div className="w-14 h-14 rounded-full bg-slate-100 flex items-center justify-center text-slate-600">
            <Wrench size={28} />
          </div>
          <div>
            <p className="text-3xl font-serif font-bold text-on-surface">{stats.inMaintenance}</p>
            <p className="text-xs uppercase tracking-widest text-outline">In Maintenance</p>
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-surface-container-lowest p-6 shadow-sm flex flex-wrap items-center gap-6 border border-outline-variant/10">
        <div className="flex items-center gap-2 text-outline">
          <Filter size={18} />
          <span className="text-xs uppercase tracking-widest font-bold">Filters:</span>
        </div>

        <div className="flex items-center gap-4">
          <div className="relative">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              className="appearance-none pl-4 pr-10 py-2 bg-surface-container-low border-none focus:ring-1 focus:ring-primary/20 rounded-sm text-sm font-medium cursor-pointer"
            >
              <option value="All">All Status</option>
              <option value="Cleaning">Cleaning</option>
              <option value="Maintenance">Maintenance</option>
            </select>
            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-outline w-4 h-4 pointer-events-none" />
          </div>

          <div className="relative">
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as any)}
              className="appearance-none pl-4 pr-10 py-2 bg-surface-container-low border-none focus:ring-1 focus:ring-primary/20 rounded-sm text-sm font-medium cursor-pointer"
            >
              <option value="All">All Room Types</option>
              <option value="Standard">Standard</option>
              <option value="Superior">Superior</option>
              <option value="Deluxe">Deluxe</option>
              <option value="Suite">Suite</option>
            </select>
            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-outline w-4 h-4 pointer-events-none" />
          </div>
        </div>
      </div>

      {/* Task Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {filteredTasks.map((task) => (
          <div key={task.id} className="bg-surface-container-lowest rounded-xl shadow-sm border border-outline-variant/10 overflow-hidden flex flex-col hover:shadow-md transition-shadow">
            <div className="p-6 flex-1 space-y-4">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="text-2xl font-serif font-bold text-on-surface">Room {task.roomNumber}</h3>
                  <p className="text-primary text-[10px] uppercase tracking-widest font-bold">{task.roomType}</p>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <span className={cn(
                    "px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-tighter",
                    task.status === 'Cleaning' ? "bg-amber-100 text-amber-700" : "bg-slate-100 text-slate-600"
                  )}>
                    {task.status}
                  </span>
                  {task.label && (
                    <span className="text-xs font-bold px-2 py-0.5 rounded bg-blue-100 text-blue-700 uppercase tracking-tight">{task.label}</span>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] uppercase tracking-widest text-outline font-bold block">Assigned To</label>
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
              Mark as Clean & Available
            </button>
          </div>
        ))}
      </div>

      {filteredTasks.length === 0 && (
        <div className="text-center py-20 bg-surface-container-low rounded-xl border-2 border-dashed border-outline-variant/30">
          <p className="text-outline font-serif text-xl italic">No pending tasks found.</p>
        </div>
      )}
    </div>
  );
}
