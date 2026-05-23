const prisma = require('../utils/db');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

exports.login = async (username, password) => {
  const user = await prisma.users.findUnique({ where: { Username: username } });
  if (!user) throw new Error('User not found');
  
  const valid = await bcrypt.compare(password, user.PasswordHash);
  if (!valid) throw new Error('Invalid credentials');
  
  const token = jwt.sign(
    { userId: user.UserID, role: user.Role }, 
    process.env.JWT_SECRET || 'fallback_secret', 
    { expiresIn: '1d' }
  );
  
  return { 
    user: { 
      id: user.UserID, 
      username: user.Username, 
      fullName: user.FullName, 
      role: user.Role 
    }, 
    token 
  };
};
