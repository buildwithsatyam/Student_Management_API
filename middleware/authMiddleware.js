const jwt = require('jsonwebtoken');
const db = require('../config/db');

async function authenticate(req, res, next) {
  const match = /^Bearer\s+(\S+)$/i.exec(req.get('Authorization') || '');
  if (!match) return res.status(401).json({ message: 'Bearer token required' });

  let token;
  try {
    token = jwt.verify(match[1], process.env.JWT_SECRET, { algorithms: ['HS256'] });
  } catch {
    return res.status(401).json({ message: 'Invalid or expired token' });
  }

  // Check the current role so a revoked admin cannot keep writing with an old token.
  const [rows] = await db.execute('SELECT id, role FROM users WHERE id = ?', [token.sub]);
  if (!rows.length) return res.status(401).json({ message: 'Account no longer exists' });
  req.user = rows[0];
  next();
}

module.exports = authenticate;
