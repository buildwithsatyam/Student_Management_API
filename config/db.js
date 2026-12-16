const mysql = require('mysql2/promise');
require('dotenv').config({ quiet: true });

const env = process.env;
const host = env.DB_HOST || '127.0.0.1';
if (!env.DB_NAME || !env.DB_USER || !env.JWT_SECRET || env.JWT_SECRET.length < 32) {
  throw new Error('Missing database settings or JWT secret. Run npm run setup first.');
}

// A pool lets different requests reuse the same database connections.
const db = mysql.createPool({
  host,
  // MySQL 8 may request an RSA key on first login. Only allow local retrieval.
  allowPublicKeyRetrieval: host === '127.0.0.1' || host === 'localhost',
  port: Number(env.DB_PORT || 3306),
  database: env.DB_NAME,
  user: env.DB_USER,
  password: env.DB_PASSWORD,
  connectionLimit: 8,
  decimalNumbers: true,
  charset: 'utf8mb4'
});

module.exports = db;
