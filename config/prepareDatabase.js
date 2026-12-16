const fs = require('node:fs');
const path = require('node:path');
const db = require('./db');

async function checkDatabase() {
  // Verify both tables even when there are no records.
  await db.execute('SELECT users.id, students.id FROM users, students LIMIT 0');
}

async function prepareDatabase() {
  const managed = process.env.RAILWAY_ENVIRONMENT_ID || process.env.INIT_SCHEMA === 'true';
  if (managed) {
    // Use the existing database selected by the host. Do not create or switch databases.
    const sql = fs.readFileSync(path.join(__dirname, '..', 'database.sql'), 'utf8');
    const definitions = sql.match(/CREATE TABLE IF NOT EXISTS [\s\S]*?;/gi) || [];
    if (definitions.length !== 2) throw new Error('Missing schema definitions');
    for (const definition of definitions) await db.query(definition);
  }
  await checkDatabase();
}

module.exports = { prepareDatabase, checkDatabase };
