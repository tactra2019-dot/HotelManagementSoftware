const prisma = require('../utils/db');

const startOfLocalDay = (value) => {
  const date = new Date(value);
  date.setHours(0, 0, 0, 0);
  return date;
};

const addDays = (value, days) => {
  const date = new Date(value);
  date.setDate(date.getDate() + days);
  return date;
};

const formatLocalDate = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const formatDayName = (date) => {
  return date.toLocaleDateString('en-US', { weekday: 'short' });
};

const getStartOfCurrentWeek = (today) => {
  const dayOfWeek = today.getDay();
  const daysSinceMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
  return addDays(today, -daysSinceMonday);
};

const buildCurrentWeekDays = () => {
  const today = startOfLocalDay(new Date());
  const monday = getStartOfCurrentWeek(today);

  return Array.from({ length: 7 }, (_, index) => {
    const date = addDays(monday, index);
    const isFuture = date > today;
    return {
      date: formatLocalDate(date),
      day: formatDayName(date),
      revenue: 0,
      isFuture,
    };
  });
};

exports.getRevenueThisWeek = async (req, res, next) => {
  try {
    const days = buildCurrentWeekDays();
    const today = startOfLocalDay(new Date());
    const startDate = getStartOfCurrentWeek(today);
    const tomorrow = addDays(today, 1);

    const revenueByDate = new Map(days.map((item) => [item.date, item.revenue]));

    const financialLogs = await prisma.financialLogs.findMany({
      where: {
        Date: {
          gte: startDate,
          lt: tomorrow,
        },
      },
      select: {
        Amount: true,
        Date: true,
      },
    });

    financialLogs.forEach((log) => {
      const logDate = startOfLocalDay(log.Date);
      if (logDate > today) {
        return;
      }

      const dateKey = formatLocalDate(logDate);
      if (revenueByDate.has(dateKey)) {
        revenueByDate.set(dateKey, revenueByDate.get(dateKey) + Number(log.Amount || 0));
      }
    });

    const data = days.map((item) => ({
      ...item,
      revenue: revenueByDate.get(item.date) || 0,
    }));

    res.json(data);
  } catch (error) {
    next(error);
  }
};

exports.getRevenueLast7Days = exports.getRevenueThisWeek;
