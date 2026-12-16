// A local operator can promote a registered user. No public admin signup route.
const db = require('../config/db');
const { emailAddress } = require('../utils/validation');

async function promote() {
  const email = emailAddress(process.argv[2]);
  const [result] = await db.execute("UPDATE users SET role = 'admin' WHERE email = ?", [email]);
  if (!result.affectedRows) throw new Error('Register this email through the API first.');
  console.log('Admin access enabled for ' + email + '. Log in again.');
}

promote().catch(error => {
  console.error(error.code || error.message);
  process.exitCode = 1;
}).finally(() => db.end());
