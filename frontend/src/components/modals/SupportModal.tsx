import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  CheckCircle2,
  Clock3,
  Eye,
  Loader2,
  MessageSquare,
  RefreshCw,
  Search,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useUser } from '../../contexts/UserContext';
import { supportService } from '../../services/api';
import { isAdminRole } from '../../utils/authStorage';

interface SupportModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type IssueType = 'BUG' | 'BOOKING' | 'PAYMENT' | 'ROOM_SERVICE' | 'ACCOUNT' | 'OTHER';
type TicketStatus = 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED';

type SupportTicket = {
  SupportID?: number;
  Subject: string;
  Message: string;
  UserID: number;
  IssueType?: IssueType;
  Status?: TicketStatus;
  AdminReply?: string | null;
  ResolvedAt?: string | null;
  CreatedAt: string;
  UpdatedAt?: string;
  User?: {
    UserID?: number;
    Username?: string;
    FullName?: string;
    Role?: string;
    GuestProfile?: {
      GuestID?: number;
      FullName?: string;
      Email?: string;
      PhoneNumber?: string;
      Address?: string;
    } | null;
  };
};

const ISSUE_TYPES: IssueType[] = ['BUG', 'BOOKING', 'PAYMENT', 'ROOM_SERVICE', 'ACCOUNT', 'OTHER'];
const STATUS_OPTIONS: TicketStatus[] = ['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'];

const extractApiData = (payload: any): SupportTicket[] => {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.tickets)) return payload.tickets;
  if (Array.isArray(payload?.data)) return payload.data;
  return [];
};

const getTicketId = (ticket?: SupportTicket | null) => {
  const id = Number(ticket?.SupportID);
  return Number.isInteger(id) && id > 0 ? id : null;
};

const extractApiTicket = (payload: any): SupportTicket | null => {
  const ticket = payload?.ticket || payload?.data || payload;
  return getTicketId(ticket) ? ticket : null;
};

const toLabel = (value?: string) => {
  const normalized = String(value || '').replace(/_/g, ' ').trim();
  if (!normalized) return 'N/A';
  return normalized.toLowerCase().replace(/\b\w/g, (letter) => letter.toUpperCase());
};

const formatDate = (value?: string | null) => {
  const date = new Date(value || '');
  if (Number.isNaN(date.getTime())) return 'N/A';
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const getGuestName = (ticket: SupportTicket) =>
  ticket.User?.GuestProfile?.FullName ||
  ticket.User?.FullName ||
  ticket.User?.Username ||
  'Guest';

const getGuestEmail = (ticket: SupportTicket) =>
  ticket.User?.GuestProfile?.Email ||
  ticket.User?.Username ||
  'N/A';

const getStatusClasses = (status?: string) => {
  switch (status) {
    case 'OPEN':
      return 'border-amber-200 bg-amber-50 text-amber-700';
    case 'IN_PROGRESS':
      return 'border-blue-200 bg-blue-50 text-blue-700';
    case 'RESOLVED':
      return 'border-emerald-200 bg-emerald-50 text-emerald-700';
    case 'CLOSED':
      return 'border-slate-200 bg-slate-100 text-slate-700';
    default:
      return 'border-slate-200 bg-slate-50 text-slate-600';
  }
};

const getIssueClasses = (issueType?: string) => {
  switch (issueType) {
    case 'BUG':
      return 'border-red-100 bg-red-50 text-red-700';
    case 'BOOKING':
      return 'border-yellow-100 bg-yellow-50 text-yellow-700';
    case 'PAYMENT':
      return 'border-emerald-100 bg-emerald-50 text-emerald-700';
    case 'ROOM_SERVICE':
      return 'border-indigo-100 bg-indigo-50 text-indigo-700';
    case 'ACCOUNT':
      return 'border-blue-100 bg-blue-50 text-blue-700';
    default:
      return 'border-slate-100 bg-slate-50 text-slate-700';
  }
};

const StatusBadge = ({ status }: { status?: string }) => (
  <span className={cn('inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-bold uppercase tracking-widest', getStatusClasses(status))}>
    <span className="h-1.5 w-1.5 rounded-full bg-current" />
    {toLabel(status)}
  </span>
);

const IssueBadge = ({ issueType }: { issueType?: string }) => (
  <span className={cn('inline-flex rounded-full border px-3 py-1 text-xs font-bold uppercase tracking-widest', getIssueClasses(issueType))}>
    {toLabel(issueType)}
  </span>
);

export function SupportModal({ isOpen, onClose }: SupportModalProps) {
  const { currentUser, profile } = useUser();
  const role = profile.role || currentUser?.role;
  const isAdmin = isAdminRole(role);

  const [guestTickets, setGuestTickets] = useState<SupportTicket[]>([]);
  const [adminTickets, setAdminTickets] = useState<SupportTicket[]>([]);
  const [selectedTicket, setSelectedTicket] = useState<SupportTicket | null>(null);

  const [issueType, setIssueType] = useState<IssueType>('BOOKING');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [replyDraft, setReplyDraft] = useState('');

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<TicketStatus | 'ALL'>('ALL');
  const [issueFilter, setIssueFilter] = useState<IssueType | 'ALL'>('ALL');
  const [showAllGuestTickets, setShowAllGuestTickets] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDetailsLoading, setIsDetailsLoading] = useState(false);
  const [actionKey, setActionKey] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const loadGuestTickets = async () => {
    try {
      setIsLoading(true);
      setErrorMsg('');
      const payload = await supportService.getMyTickets();
      setGuestTickets(extractApiData(payload));
    } catch (error: any) {
      setGuestTickets([]);
      setErrorMsg(error?.message || error?.error || 'Could not load your support tickets.');
    } finally {
      setIsLoading(false);
    }
  };

  const loadAdminTickets = async () => {
    try {
      setIsLoading(true);
      setErrorMsg('');
      const payload = await supportService.getAdminTickets();
      setAdminTickets(extractApiData(payload));
    } catch (error: any) {
      setAdminTickets([]);
      setErrorMsg(error?.message || error?.error || 'Could not load support tickets.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (!isOpen) return;

    setErrorMsg('');
    setSuccessMsg('');
    setSelectedTicket(null);
    setShowAllGuestTickets(false);

    if (isAdmin) {
      loadAdminTickets();
    } else {
      loadGuestTickets();
    }
  }, [isOpen, isAdmin]);

  const submitGuestTicket = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!subject.trim() || !message.trim()) {
      setErrorMsg('Subject and message are required.');
      return;
    }

    try {
      setIsSubmitting(true);
      setErrorMsg('');
      await supportService.createTicket({
        issueType,
        subject: subject.trim(),
        message: message.trim(),
      });
      setSubject('');
      setMessage('');
      setIssueType('BOOKING');
      setSuccessMsg('Your support ticket has been submitted.');
      await loadGuestTickets();
    } catch (error: any) {
      setErrorMsg(error?.message || error?.error || 'Could not submit your support ticket.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const filteredAdminTickets = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();

    return adminTickets.filter((ticket) => {
      const matchesSearch = !term || [
        getGuestName(ticket),
        getGuestEmail(ticket),
        ticket.Subject,
        ticket.Message,
      ].some((value) => String(value || '').toLowerCase().includes(term));

      const matchesStatus = statusFilter === 'ALL' || ticket.Status === statusFilter;
      const matchesIssue = issueFilter === 'ALL' || ticket.IssueType === issueFilter;

      return matchesSearch && matchesStatus && matchesIssue;
    });
  }, [adminTickets, issueFilter, searchTerm, statusFilter]);

  const adminStats = useMemo(() => {
    const open = adminTickets.filter((ticket) => ticket.Status === 'OPEN').length;
    const inProgress = adminTickets.filter((ticket) => ticket.Status === 'IN_PROGRESS').length;
    const completed = adminTickets.filter((ticket) => ['RESOLVED', 'CLOSED'].includes(String(ticket.Status))).length;

    return {
      total: adminTickets.length,
      open,
      inProgress,
      completed,
    };
  }, [adminTickets]);

  const visibleGuestTickets = showAllGuestTickets ? guestTickets : guestTickets.slice(0, 4);

  const updateTicketInState = (updatedTicket: SupportTicket) => {
    const updatedTicketId = getTicketId(updatedTicket);
    if (!updatedTicketId) return;

    setAdminTickets((tickets) => tickets.map((ticket) => getTicketId(ticket) === updatedTicketId ? updatedTicket : ticket));
    setSelectedTicket(updatedTicket);
  };

  const openTicketDetails = async (ticket: SupportTicket) => {
    const ticketId = getTicketId(ticket);
    if (!ticketId) {
      setErrorMsg('Invalid support ticket ID');
      return;
    }

    try {
      setIsDetailsLoading(true);
      setErrorMsg('');
      setSelectedTicket(ticket);
      setReplyDraft(ticket.AdminReply || '');
      const payload = await supportService.getAdminTicketById(ticketId);
      const loadedTicket = extractApiTicket(payload);
      if (!loadedTicket) {
        throw new Error('Invalid support ticket response');
      }
      setSelectedTicket(loadedTicket);
      setReplyDraft(loadedTicket.AdminReply || '');
    } catch (error: any) {
      setErrorMsg(error?.message || error?.error || 'Could not load ticket details.');
    } finally {
      setIsDetailsLoading(false);
    }
  };

  const updateTicketStatus = async (ticket: SupportTicket, status: TicketStatus) => {
    const ticketId = getTicketId(ticket);
    if (!ticketId) {
      setErrorMsg('Invalid support ticket ID');
      return;
    }

    const key = `${ticketId}-${status}`;
    try {
      setActionKey(key);
      setErrorMsg('');
      const payload = await supportService.updateAdminTicketStatus(ticketId, status);
      const updatedTicket = extractApiTicket(payload);
      if (!updatedTicket) {
        throw new Error('Invalid support ticket response');
      }
      updateTicketInState(updatedTicket);
    } catch (error: any) {
      setErrorMsg(error?.message || error?.error || 'Could not update ticket status.');
    } finally {
      setActionKey('');
    }
  };

  const saveTicketReply = async () => {
    const ticketId = getTicketId(selectedTicket);
    if (!ticketId) {
      setErrorMsg('Invalid support ticket ID');
      return;
    }

    try {
      setActionKey(`${ticketId}-reply`);
      setErrorMsg('');
      const payload = await supportService.replyToAdminTicket(ticketId, replyDraft);
      const updatedTicket = extractApiTicket(payload);
      if (!updatedTicket) {
        throw new Error('Invalid support ticket response');
      }
      updateTicketInState(updatedTicket);
      setSuccessMsg('Reply saved.');
    } catch (error: any) {
      setErrorMsg(error?.message || error?.error || 'Could not save reply.');
    } finally {
      setActionKey('');
    }
  };

  const deleteTicket = async (ticket: SupportTicket) => {
    const ticketId = getTicketId(ticket);
    if (!ticketId) {
      setErrorMsg('Invalid support ticket ID');
      return;
    }

    const shouldDelete = window.confirm(`Delete support ticket #${ticketId}?`);
    if (!shouldDelete) return;

    try {
      setActionKey(`${ticketId}-delete`);
      setErrorMsg('');
      await supportService.deleteAdminTicket(ticketId);
      setAdminTickets((tickets) => tickets.filter((item) => getTicketId(item) !== ticketId));
      if (getTicketId(selectedTicket) === ticketId) {
        setSelectedTicket(null);
      }
    } catch (error: any) {
      setErrorMsg(error?.message || error?.error || 'Could not delete ticket.');
    } finally {
      setActionKey('');
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 bg-slate-950/60 backdrop-blur-sm"
        />

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 18 }}
          className={cn(
            'relative flex w-full flex-col overflow-hidden rounded-2xl bg-white shadow-2xl',
            isAdmin ? 'max-h-[85vh] max-w-[1200px]' : 'max-h-[85vh] max-w-[1040px]'
          )}
        >
          <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-6 py-5">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-yellow-600">
                {isAdmin ? 'Customer Support Operations' : 'Guest Assistance'}
              </p>
              <h3 className="mt-1 font-serif text-2xl font-bold text-slate-950">
                {isAdmin ? 'Support Ticket Management' : 'Support Center'}
              </h3>
            </div>
            <button
              onClick={onClose}
              className="rounded-full p-2 text-slate-400 transition-colors hover:bg-slate-200 hover:text-slate-700"
              aria-label="Close support"
            >
              <X size={22} />
            </button>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto p-6">
            {errorMsg && (
              <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-[15px] font-semibold text-red-700">
                {errorMsg}
              </div>
            )}

            {successMsg && (
              <div className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-[15px] font-semibold text-emerald-700">
                {successMsg}
              </div>
            )}

            {isAdmin ? (
              <div className="space-y-5">
                <section className="grid grid-cols-1 gap-4 md:grid-cols-4">
                  {[
                    { label: 'Total Tickets', value: adminStats.total, icon: MessageSquare },
                    { label: 'Open', value: adminStats.open, icon: Clock3 },
                    { label: 'In Progress', value: adminStats.inProgress, icon: RefreshCw },
                    { label: 'Resolved / Closed', value: adminStats.completed, icon: CheckCircle2 },
                  ].map((stat) => {
                    const Icon = stat.icon;
                    return (
                      <div key={stat.label} className="rounded-xl border border-slate-100 bg-white p-5 shadow-sm">
                        <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-yellow-50 text-yellow-700">
                          <Icon size={20} />
                        </div>
                        <p className="text-3xl font-bold text-slate-950">{stat.value}</p>
                        <p className="mt-1 text-xs font-bold uppercase tracking-widest text-slate-400">{stat.label}</p>
                      </div>
                    );
                  })}
                </section>

                <section className="rounded-xl border border-slate-100 bg-white p-5 shadow-sm">
                  <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                    <div className="relative lg:col-span-6">
                      <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
                      <input
                        value={searchTerm}
                        onChange={(event) => setSearchTerm(event.target.value)}
                        placeholder="Search guest, email, or subject"
                        className="h-12 w-full rounded-lg border border-slate-200 bg-slate-50 pl-12 pr-4 text-base text-slate-900 outline-none transition-all focus:border-yellow-500 focus:ring-2 focus:ring-yellow-500/20"
                      />
                    </div>

                    <select
                      value={statusFilter}
                      onChange={(event) => setStatusFilter(event.target.value as TicketStatus | 'ALL')}
                      className="h-12 rounded-lg border border-slate-200 bg-slate-50 px-4 text-[15px] font-semibold text-slate-700 outline-none focus:border-yellow-500 focus:ring-2 focus:ring-yellow-500/20 lg:col-span-2"
                    >
                      <option value="ALL">All Statuses</option>
                      {STATUS_OPTIONS.map((status) => (
                        <option key={status} value={status}>{toLabel(status)}</option>
                      ))}
                    </select>

                    <select
                      value={issueFilter}
                      onChange={(event) => setIssueFilter(event.target.value as IssueType | 'ALL')}
                      className="h-12 rounded-lg border border-slate-200 bg-slate-50 px-4 text-[15px] font-semibold text-slate-700 outline-none focus:border-yellow-500 focus:ring-2 focus:ring-yellow-500/20 lg:col-span-2"
                    >
                      <option value="ALL">All Issue Types</option>
                      {ISSUE_TYPES.map((type) => (
                        <option key={type} value={type}>{toLabel(type)}</option>
                      ))}
                    </select>

                    <button
                      type="button"
                      onClick={loadAdminTickets}
                      disabled={isLoading}
                      className="inline-flex h-12 items-center justify-center gap-2 rounded-lg border border-slate-200 px-4 text-[15px] font-bold uppercase tracking-widest text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-60 lg:col-span-2"
                    >
                      {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
                      Refresh
                    </button>
                  </div>
                </section>

                <section className="overflow-hidden rounded-xl border border-slate-100 bg-white shadow-sm">
                  <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-widest text-slate-400">Ticket Queue</p>
                      <h4 className="font-serif text-xl font-bold text-slate-950">{filteredAdminTickets.length} tickets</h4>
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[980px] border-collapse text-left">
                      <thead>
                        <tr className="bg-slate-50">
                          {['Ticket ID', 'Guest', 'Issue', 'Subject', 'Status', 'Created', 'Actions'].map((header) => (
                            <th key={header} className="px-5 py-4 text-xs font-bold uppercase tracking-widest text-slate-500">
                              {header}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-[15px]">
                        {isLoading ? (
                          <tr>
                            <td colSpan={7} className="px-5 py-12 text-center text-slate-500">
                              <Loader2 className="mx-auto mb-3 h-6 w-6 animate-spin text-yellow-600" />
                              Loading support tickets...
                            </td>
                          </tr>
                        ) : filteredAdminTickets.length === 0 ? (
                          <tr>
                            <td colSpan={7} className="px-5 py-12 text-center text-slate-500">
                              No support tickets match these filters.
                            </td>
                          </tr>
                        ) : filteredAdminTickets.map((ticket, index) => (
                          <tr key={getTicketId(ticket) || `admin-ticket-${index}`} className="transition-colors hover:bg-slate-50/70">
                            <td className="px-5 py-4 font-mono text-sm font-bold text-slate-600">#{getTicketId(ticket) || 'N/A'}</td>
                            <td className="px-5 py-4">
                              <p className="font-semibold text-slate-900">{getGuestName(ticket)}</p>
                              <p className="mt-0.5 text-sm text-slate-500">{getGuestEmail(ticket)}</p>
                            </td>
                            <td className="px-5 py-4"><IssueBadge issueType={ticket.IssueType} /></td>
                            <td className="max-w-[280px] px-5 py-4">
                              <p className="truncate font-semibold text-slate-800">{ticket.Subject}</p>
                            </td>
                            <td className="px-5 py-4"><StatusBadge status={ticket.Status} /></td>
                            <td className="px-5 py-4 text-slate-500">{formatDate(ticket.CreatedAt)}</td>
                            <td className="px-5 py-4">
                              <button
                                type="button"
                                onClick={() => openTicketDetails(ticket)}
                                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-4 py-2.5 text-[13px] font-bold uppercase tracking-widest text-slate-700 transition-colors hover:bg-slate-50"
                              >
                                <Eye size={15} />
                                View Details
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-[0.95fr_1.05fr]">
                <section className="rounded-xl border border-slate-100 bg-slate-50 p-6">
                  <p className="text-xs font-bold uppercase tracking-widest text-yellow-600">New Support Ticket</p>
                  <h4 className="mt-1 font-serif text-2xl font-bold text-slate-950">How can we help?</h4>
                  <p className="mt-2 text-[15px] leading-6 text-slate-500">Send a note to the hotel team and we will follow up in your ticket history.</p>

                  <form onSubmit={submitGuestTicket} className="mt-6 space-y-5">
                    <div>
                      <label className="mb-2 block text-[15px] font-bold text-slate-700">Issue Type</label>
                      <select
                        value={issueType}
                        onChange={(event) => setIssueType(event.target.value as IssueType)}
                        className="h-12 w-full rounded-lg border border-slate-200 bg-white px-4 text-base text-slate-900 outline-none transition-all focus:border-yellow-500 focus:ring-2 focus:ring-yellow-500/20"
                      >
                        {ISSUE_TYPES.map((type) => (
                          <option key={type} value={type}>{toLabel(type)}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="mb-2 block text-[15px] font-bold text-slate-700">Subject</label>
                      <input
                        value={subject}
                        onChange={(event) => setSubject(event.target.value)}
                        placeholder="Briefly describe the issue"
                        className="h-12 w-full rounded-lg border border-slate-200 bg-white px-4 text-base text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-yellow-500 focus:ring-2 focus:ring-yellow-500/20"
                      />
                    </div>

                    <div>
                      <label className="mb-2 block text-[15px] font-bold text-slate-700">Message</label>
                      <textarea
                        value={message}
                        onChange={(event) => setMessage(event.target.value)}
                        rows={6}
                        placeholder="Share the details our team needs to help you"
                        className="w-full resize-none rounded-lg border border-slate-200 bg-white px-4 py-3 text-base text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-yellow-500 focus:ring-2 focus:ring-yellow-500/20"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={isSubmitting || !subject.trim() || !message.trim()}
                      className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-slate-950 px-5 text-base font-bold text-white transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {isSubmitting ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
                      Submit Ticket
                    </button>
                  </form>
                </section>

                <section className="rounded-xl border border-slate-100 bg-white shadow-sm">
                  <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-widest text-slate-400">My Recent Tickets</p>
                      <h4 className="font-serif text-xl font-bold text-slate-950">{guestTickets.length} submitted</h4>
                    </div>
                    <button
                      type="button"
                      onClick={loadGuestTickets}
                      disabled={isLoading}
                      className="rounded-lg border border-slate-200 p-2 text-slate-500 transition-colors hover:bg-slate-50 disabled:opacity-50"
                      aria-label="Refresh support tickets"
                    >
                      {isLoading ? <Loader2 size={18} className="animate-spin" /> : <RefreshCw size={18} />}
                    </button>
                  </div>

                  <div className="p-5">
                    {isLoading ? (
                      <div className="py-12 text-center text-slate-500">
                        <Loader2 className="mx-auto mb-3 h-6 w-6 animate-spin text-yellow-600" />
                        Loading your support history...
                      </div>
                    ) : guestTickets.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 px-5 py-12 text-center">
                        <p className="font-serif text-xl font-bold text-slate-800">No support tickets yet.</p>
                        <p className="mt-2 text-[15px] text-slate-500">When you submit a request, it will appear here.</p>
                      </div>
                    ) : (
                      <>
                        <div className="space-y-3">
                          {visibleGuestTickets.map((ticket, index) => (
                            <article key={getTicketId(ticket) || `guest-ticket-${index}`} className="rounded-xl border border-slate-100 bg-white p-4 shadow-sm">
                              <div className="flex flex-wrap items-start justify-between gap-3">
                                <div className="min-w-0">
                                  <p className="font-mono text-sm font-bold text-slate-400">#{getTicketId(ticket) || 'N/A'}</p>
                                  <h5 className="mt-1 truncate text-base font-bold text-slate-950">{ticket.Subject}</h5>
                                </div>
                                <StatusBadge status={ticket.Status} />
                              </div>

                              <div className="mt-3 flex flex-wrap items-center gap-2">
                                <IssueBadge issueType={ticket.IssueType} />
                                <span className="text-xs font-semibold uppercase tracking-widest text-slate-400">
                                  {formatDate(ticket.CreatedAt)}
                                </span>
                              </div>

                              {ticket.AdminReply && (
                                <div className="mt-4 rounded-lg border border-yellow-100 bg-yellow-50/70 p-3">
                                  <p className="mb-1 text-xs font-bold uppercase tracking-widest text-yellow-700">Admin Reply</p>
                                  <p className="line-clamp-3 text-[15px] leading-6 text-slate-700">{ticket.AdminReply}</p>
                                </div>
                              )}
                            </article>
                          ))}
                        </div>

                        {guestTickets.length > 4 && (
                          <button
                            type="button"
                            onClick={() => setShowAllGuestTickets((value) => !value)}
                            className="mt-4 w-full rounded-lg border border-slate-200 px-4 py-3 text-[15px] font-bold text-slate-700 transition-colors hover:bg-slate-50"
                          >
                            {showAllGuestTickets ? 'Show Recent Tickets' : 'View All Tickets'}
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </section>
              </div>
            )}
          </div>
        </motion.div>

        {selectedTicket && (
          <div className="fixed inset-0 z-[230] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">
            <div className="flex max-h-[85vh] w-full max-w-[920px] flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
              <div className="flex items-start justify-between border-b border-slate-100 bg-slate-50 px-6 py-5">
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest text-yellow-600">Ticket #{getTicketId(selectedTicket) || 'N/A'}</p>
                  <h4 className="mt-1 font-serif text-2xl font-bold text-slate-950">Ticket Details</h4>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedTicket(null)}
                  className="rounded-full p-2 text-slate-400 transition-colors hover:bg-slate-200 hover:text-slate-700"
                  aria-label="Close ticket details"
                >
                  <X size={22} />
                </button>
              </div>

              {isDetailsLoading ? (
                <div className="flex min-h-80 items-center justify-center">
                  <Loader2 className="h-8 w-8 animate-spin text-yellow-600" />
                </div>
              ) : (
                <div className="min-h-0 flex-1 overflow-y-auto p-6">
                  <div className="grid grid-cols-1 gap-5 lg:grid-cols-[0.75fr_1.25fr]">
                    <aside className="space-y-5">
                      <section className="rounded-xl border border-slate-100 bg-slate-50 p-5">
                        <p className="mb-4 text-xs font-bold uppercase tracking-widest text-slate-400">Guest</p>
                        <div className="space-y-2 text-[15px] text-slate-700">
                          <p><span className="font-bold text-slate-950">Name:</span> {getGuestName(selectedTicket)}</p>
                          <p><span className="font-bold text-slate-950">Email:</span> {getGuestEmail(selectedTicket)}</p>
                          <p><span className="font-bold text-slate-950">Phone:</span> {selectedTicket.User?.GuestProfile?.PhoneNumber || 'N/A'}</p>
                        </div>
                      </section>

                      <section className="rounded-xl border border-slate-100 bg-slate-50 p-5">
                        <p className="mb-4 text-xs font-bold uppercase tracking-widest text-slate-400">Status Flow</p>
                        <div className="space-y-3">
                          {STATUS_OPTIONS.map((status) => (
                            <button
                              key={status}
                              type="button"
                              onClick={() => updateTicketStatus(selectedTicket, status)}
                              disabled={Boolean(actionKey) || selectedTicket.Status === status}
                              className={cn(
                                'flex w-full items-center justify-between rounded-lg border px-4 py-3 text-left text-[13px] font-bold uppercase tracking-widest transition-colors disabled:cursor-not-allowed',
                                selectedTicket.Status === status
                                  ? getStatusClasses(status)
                                  : 'border-slate-200 text-slate-600 hover:bg-white disabled:opacity-50'
                              )}
                            >
                              <span>{toLabel(status)}</span>
                              {actionKey === `${getTicketId(selectedTicket)}-${status}` && <Loader2 size={15} className="animate-spin" />}
                            </button>
                          ))}
                        </div>
                      </section>
                    </aside>

                    <main className="space-y-5">
                      <section className="rounded-xl border border-slate-100 bg-white p-5">
                        <div className="mb-4 flex flex-wrap items-center gap-2">
                          <IssueBadge issueType={selectedTicket.IssueType} />
                          <StatusBadge status={selectedTicket.Status} />
                          <span className="text-xs font-semibold uppercase tracking-widest text-slate-400">{formatDate(selectedTicket.CreatedAt)}</span>
                        </div>
                        <h5 className="text-xl font-bold text-slate-950">{selectedTicket.Subject}</h5>
                        <p className="mt-4 max-h-48 overflow-y-auto whitespace-pre-wrap rounded-lg bg-slate-50 p-4 text-[15px] leading-7 text-slate-600">{selectedTicket.Message}</p>
                      </section>

                      <section className="rounded-xl border border-yellow-100 bg-yellow-50/60 p-5">
                        <label className="mb-3 block text-xs font-bold uppercase tracking-widest text-yellow-700">Reply To Guest</label>
                        <textarea
                          value={replyDraft}
                          onChange={(event) => setReplyDraft(event.target.value)}
                          rows={5}
                          className="w-full resize-none rounded-lg border border-yellow-200 bg-white px-4 py-3 text-base text-slate-900 outline-none transition-all focus:border-yellow-500 focus:ring-2 focus:ring-yellow-500/20"
                          placeholder="Write a reply the guest can see..."
                        />
                        <div className="mt-4 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                          <button
                            type="button"
                            onClick={() => deleteTicket(selectedTicket)}
                            disabled={Boolean(actionKey)}
                            className="inline-flex items-center justify-center gap-2 rounded-lg border border-red-200 px-4 py-2.5 text-[15px] font-bold text-red-600 transition-colors hover:bg-red-50 disabled:opacity-40"
                          >
                            <Trash2 size={16} />
                            Delete Ticket
                          </button>
                          <button
                            type="button"
                            onClick={saveTicketReply}
                            disabled={Boolean(actionKey)}
                            className="inline-flex items-center justify-center gap-2 rounded-lg bg-slate-950 px-5 py-2.5 text-[15px] font-bold text-white transition-colors hover:bg-slate-800 disabled:opacity-40"
                          >
                            {actionKey === `${getTicketId(selectedTicket)}-reply` ? <Loader2 size={16} className="animate-spin" /> : <MessageSquare size={16} />}
                            Save Reply
                          </button>
                        </div>
                      </section>
                    </main>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </AnimatePresence>
  );
}
