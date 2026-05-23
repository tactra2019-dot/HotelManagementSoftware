const prisma = require('../utils/db');
const { createInternalNotification } = require('./notificationController');
const { normalizeRole } = require('../utils/userDto');

const ISSUE_TYPES = ['BUG', 'BOOKING', 'PAYMENT', 'ROOM_SERVICE', 'ACCOUNT', 'OTHER'];
const TICKET_STATUSES = ['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'];

const ticketInclude = {
  User: {
    select: {
      UserID: true,
      Username: true,
      FullName: true,
      Role: true,
      Avatar: true,
      GuestProfile: {
        select: {
          GuestID: true,
          FullName: true,
          Email: true,
          PhoneNumber: true,
          Address: true,
        },
      },
    },
  },
};

const parseId = (value) => {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
};

const getAuthUserId = (req) => parseId(req.user?.userId ?? req.user?.UserID);

const normalizeChoice = (value, allowed, fallback = null) => {
  const normalized = String(value || '').trim().toUpperCase().replace(/\s+/g, '_');
  return allowed.includes(normalized) ? normalized : fallback;
};

const getIssueType = (value) => normalizeChoice(value, ISSUE_TYPES, 'OTHER');
const getStatus = (value) => normalizeChoice(value, TICKET_STATUSES);

const getGuestName = (ticket) =>
  ticket?.User?.GuestProfile?.FullName ||
  ticket?.User?.FullName ||
  ticket?.User?.Username ||
  'Guest';

const emitSupportChanged = (event, ticket) => {
  if (global.io) {
    global.io.emit('supportTicketChanged', {
      event,
      ticketId: ticket?.SupportID,
      userId: ticket?.UserID,
      status: ticket?.Status,
    });
  }
};

const sendValidationError = (res, message) =>
  res.status(400).json({ success: false, message });

const buildSearchWhere = (search) => {
  const term = String(search || '').trim();
  if (!term) return {};

  return {
    OR: [
      { Subject: { contains: term } },
      { Message: { contains: term } },
      { User: { is: { Username: { contains: term } } } },
      { User: { is: { FullName: { contains: term } } } },
      { User: { is: { GuestProfile: { is: { Email: { contains: term } } } } } },
      { User: { is: { GuestProfile: { is: { FullName: { contains: term } } } } } },
    ],
  };
};

const buildAdminWhere = (query = {}) => {
  const where = buildSearchWhere(query.search);
  const status = getStatus(query.status);
  const rawIssueType = String(query.issueType || '').trim().toUpperCase();
  const issueType = rawIssueType && rawIssueType !== 'ALL' ? normalizeChoice(rawIssueType, ISSUE_TYPES) : null;

  if (status) {
    where.Status = status;
  }

  if (query.issueType && issueType) {
    where.IssueType = issueType;
  }

  return where;
};

exports.getMyTickets = async (req, res, next) => {
  try {
    const userId = getAuthUserId(req);
    if (!userId) {
      return res.status(401).json({ success: false, message: 'Not authorized' });
    }

    const tickets = await prisma.supportTickets.findMany({
      where: { UserID: userId },
      orderBy: { CreatedAt: 'desc' },
      include: ticketInclude,
    });

    res.json({ success: true, tickets });
  } catch (error) {
    next(error);
  }
};

exports.createGuestTicket = async (req, res, next) => {
  try {
    if (normalizeRole(req.user?.role) === 'ADMIN') {
      return res.status(403).json({
        success: false,
        message: 'Admins should manage support tickets from the admin support dashboard.',
      });
    }

    const userId = getAuthUserId(req);
    if (!userId) {
      return res.status(401).json({ success: false, message: 'Not authorized' });
    }

    const subject = String(req.body?.subject ?? req.body?.Subject ?? '').trim();
    const message = String(req.body?.message ?? req.body?.Message ?? '').trim();
    const issueType = getIssueType(req.body?.issueType ?? req.body?.IssueType);

    if (!subject) {
      return sendValidationError(res, 'Subject is required');
    }

    if (!message) {
      return sendValidationError(res, 'Message is required');
    }

    const user = await prisma.users.findUnique({
      where: { UserID: userId },
      select: { UserID: true },
    });

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const ticket = await prisma.supportTickets.create({
      data: {
        Subject: subject,
        Message: message,
        IssueType: issueType,
        Status: 'OPEN',
        UserID: userId,
      },
      include: ticketInclude,
    });

    await createInternalNotification(
      'Support Ticket Created',
      `${getGuestName(ticket)} submitted ${ticket.IssueType}: ${ticket.Subject}`,
      'support'
    );

    emitSupportChanged('created', ticket);

    res.status(201).json({ success: true, ticket });
  } catch (error) {
    next(error);
  }
};

exports.getAdminTickets = async (req, res, next) => {
  try {
    const page = parseId(req.query.page) || 1;
    const limit = Math.min(parseId(req.query.limit) || 100, 200);
    const skip = (page - 1) * limit;
    const where = buildAdminWhere(req.query);

    const [tickets, totalCount] = await Promise.all([
      prisma.supportTickets.findMany({
        where,
        skip,
        take: limit,
        orderBy: { CreatedAt: 'desc' },
        include: ticketInclude,
      }),
      prisma.supportTickets.count({ where }),
    ]);

    res.json({
      success: true,
      tickets,
      pagination: {
        totalCount,
        currentPage: page,
        totalPages: Math.ceil(totalCount / limit),
      },
    });
  } catch (error) {
    next(error);
  }
};

exports.getAdminTicketById = async (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    if (!id) {
      return sendValidationError(res, 'Invalid support ticket ID');
    }

    const ticket = await prisma.supportTickets.findUnique({
      where: { SupportID: id },
      include: ticketInclude,
    });

    if (!ticket) {
      return res.status(404).json({ success: false, message: 'Support ticket not found' });
    }

    res.json({ success: true, ticket });
  } catch (error) {
    next(error);
  }
};

exports.updateAdminTicketStatus = async (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    const status = getStatus(req.body?.status ?? req.body?.Status);

    if (!id) {
      return sendValidationError(res, 'Invalid support ticket ID');
    }

    if (!status) {
      return sendValidationError(res, `Status must be one of: ${TICKET_STATUSES.join(', ')}`);
    }

    const existing = await prisma.supportTickets.findUnique({
      where: { SupportID: id },
      select: { SupportID: true },
    });

    if (!existing) {
      return res.status(404).json({ success: false, message: 'Support ticket not found' });
    }

    const ticket = await prisma.supportTickets.update({
      where: { SupportID: id },
      data: {
        Status: status,
        ResolvedAt: ['RESOLVED', 'CLOSED'].includes(status) ? new Date() : null,
      },
      include: ticketInclude,
    });

    await createInternalNotification(
      'Support Ticket Status Updated',
      `Support ticket #${ticket.SupportID} is now ${ticket.Status}.`,
      'support'
    );

    emitSupportChanged('status_updated', ticket);

    res.json({ success: true, ticket });
  } catch (error) {
    next(error);
  }
};

exports.replyToAdminTicket = async (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    if (!id) {
      return sendValidationError(res, 'Invalid support ticket ID');
    }

    const reply = String(req.body?.adminReply ?? req.body?.AdminReply ?? '').trim();
    const existing = await prisma.supportTickets.findUnique({
      where: { SupportID: id },
      select: { SupportID: true },
    });

    if (!existing) {
      return res.status(404).json({ success: false, message: 'Support ticket not found' });
    }

    const ticket = await prisma.supportTickets.update({
      where: { SupportID: id },
      data: { AdminReply: reply || null },
      include: ticketInclude,
    });

    await createInternalNotification(
      'Support Ticket Replied',
      `A reply was saved for support ticket #${ticket.SupportID}.`,
      'support'
    );

    emitSupportChanged('reply_updated', ticket);

    res.json({ success: true, ticket });
  } catch (error) {
    next(error);
  }
};

exports.deleteAdminTicket = async (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    if (!id) {
      return sendValidationError(res, 'Invalid support ticket ID');
    }

    const existing = await prisma.supportTickets.findUnique({
      where: { SupportID: id },
      select: { SupportID: true },
    });

    if (!existing) {
      return res.status(404).json({ success: false, message: 'Support ticket not found' });
    }

    await prisma.supportTickets.delete({ where: { SupportID: id } });
    emitSupportChanged('deleted', { SupportID: id });

    res.json({ success: true, message: 'Support ticket deleted successfully' });
  } catch (error) {
    next(error);
  }
};

exports.getTickets = exports.getAdminTickets;
exports.getTicketById = exports.getAdminTicketById;
exports.createTicket = exports.createGuestTicket;
exports.updateTicket = exports.updateAdminTicketStatus;
exports.deleteTicket = exports.deleteAdminTicket;
