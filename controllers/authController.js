const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const db = require('../config/db');
const { emailAddress, invalid } = require('../utils/validation');

function credentials(body) {
  const email = emailAddress(body?.email);
  const password = body?.password;
  // bcrypt only uses the first 72 bytes, so reject longer passwords.
  if (typeof password !== 'string' || password.trim().length < 8 || Buffer.byteLength(password) > 72) {
    invalid('Password must be at least 8 characters and at most 72 bytes.');
  }
  return { email, password };
}

async function register(req, res) {
  const { email, password } = credentials(req.body);
  const hash = await bcrypt.hash(password, 10);
  // The database assigns the student role. A client cannot choose admin.
  const [result] = await db.execute(
    'INSERT INTO users (email, password_hash) VALUES (?, ?)', [email, hash]
  );
  res.status(201).json({ message: 'User registered', user: { id: result.insertId, email, role: 'student' } });
}

async function login(req, res) {
  const { email, password } = credentials(req.body);
  const [rows] = await db.execute(
    'SELECT id, email, password_hash, role FROM users WHERE email = ?', [email]
  );
  const user = rows[0];
  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    return res.status(401).json({ message: 'Incorrect email or password' });
  }

  const token = jwt.sign({ role: user.role }, process.env.JWT_SECRET, {
    subject: String(user.id), algorithm: 'HS256', expiresIn: '1h'
  });
  res.json({ token, user: { id: user.id, email: user.email, role: user.role } });
}

module.exports = { register, login };
