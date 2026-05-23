const prisma = require('../utils/db');

exports.createTicket = async (req, res, next) => {
  try {
    const { subject, message } = req.body;
    
    if (!subject || !message) {
      return res.status(400).json({ success: false, error: 'ValidationError', message: 'Subject and message are required' });
    }

    let userId = req.user?.UserID;
    if (!userId) {
       // Fallback for prototype if req.user is missing
       const defaultUser = await prisma.users.findFirst();
       if (!defaultUser) {
           return res.status(404).json({ success: false, error: 'UserNotFound', message: 'No user found in the system.'});
       }
       userId = defaultUser.UserID;
    }

    const ticket = await prisma.supportTickets.create({
      data: {
        Subject: subject,
        Message: message,
        UserID: userId
      }
    });

    res.status(201).json({ success: true, data: ticket, message: 'Support ticket created successfully' });
  } catch (error) {
    next(error);
  }
};
