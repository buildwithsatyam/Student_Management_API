const mysql = require('mysql2/promise');
require('dotenv').config({ quiet: true });

// Local setup uses DB_* variables. Railway can supply its native MySQL variables.
const env = process.env;
const host = env.DB_HOST || env.MYSQLHOST || '127.0.0.1';
const database = env.DB_NAME || env.MYSQLDATABASE;
const user = env.DB_USER || env.MYSQLUSER;
if (!database || !user || !env.JWT_SECRET || env.JWT_SECRET.length < 32) {
  throw new Error('Set database variables and a 32+ character JWT_SECRET. For local setup run npm run setup.');
}

const local = host === '127.0.0.1' || host === 'localhost';
const internal = Boolean(env.RAILWAY_ENVIRONMENT_ID) && host.endsWith('.railway.internal');
const db = mysql.createPool({
  host, database, user,
  allowPublicKeyRetrieval: local || internal,
  port: Number(env.DB_PORT || env.MYSQLPORT || 3306),
  password: env.DB_PASSWORD ?? env.MYSQLPASSWORD,
  ssl: env.DB_SSL_CA ? { ca: env.DB_SSL_CA.replace(/\\n/g, '\n'), rejectUnauthorized: true } : undefined,
  connectionLimit: 8,
  decimalNumbers: true,
  charset: 'utf8mb4'
});

module.exports = db;
