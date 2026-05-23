const prisma = require('../utils/db');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

exports.login = async (req, res, next) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password are required' });
    }

    const user = await prisma.users.findUnique({
      where: { Username: username }
    });

    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const validPassword = await bcrypt.compare(password, user.PasswordHash);
    
    if (!validPassword && password !== user.PasswordHash) { // Fallback if somehow seeded plain text previously
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const token = jwt.sign(
      { userId: user.UserID, role: user.Role, username: user.Username },
      process.env.JWT_SECRET || 'dua_leo_super_secret',
      { expiresIn: '24h' }
    );

    res.json({
      message: 'Login successful',
      token,
      user: {
        id: user.UserID,
        username: user.Username,
        fullName: user.FullName,
        role: user.Role
      }
    });

  } catch (error) {
    next(error);
  }
};
