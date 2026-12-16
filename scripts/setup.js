// First run only: create the schema, a local MySQL account and a private .env.
const mysql = require('mysql2/promise');
const fs = require('node:fs');
const crypto = require('node:crypto');
const readline = require('node:readline/promises');
const { Writable } = require('node:stream');

async function askPassword() {
  // Discard the terminal's echo. The password is never printed or saved.
  const muted = new Writable({ write(chunk, encoding, done) { done(); } });
  const rl = readline.createInterface({
    input: process.stdin, output: muted, terminal: Boolean(process.stdin.isTTY), historySize: 0
  });
  process.stdout.write('Local MySQL root password (typing is hidden): ');
  try {
    return await rl.question('');
  } finally {
    rl.close();
    console.log();
  }
}

async function setup() {
  if (fs.existsSync('.env')) {
    console.log('Keeping your existing .env and database.');
    return;
  }

  const host = '127.0.0.1';
  const port = Number(process.env.MYSQL_SETUP_PORT || 3306);
  console.log('Creating student_api_assignment on local MySQL port ' + port + '.');
  const db = await mysql.createConnection({
    allowPublicKeyRetrieval: host === '127.0.0.1',
    host, port, user: 'root', password: await askPassword(), multipleStatements: true
  });
  try {
    // Only the bundled SQL file is run as a script, never an HTTP request.
    await db.query(fs.readFileSync('database.sql', 'utf8'));
    const user = 'student_api_' + crypto.randomBytes(6).toString('hex');
    const password = crypto.randomBytes(24).toString('hex') + 'Zg6!';
    const secret = crypto.randomBytes(48).toString('hex');
    await db.query("CREATE USER ?@'127.0.0.1' IDENTIFIED BY ?", [user, password]);
    for (const table of ['users', 'students']) {
      await db.query("GRANT SELECT, INSERT, UPDATE, DELETE ON student_api_assignment." +
        table + " TO ?@'127.0.0.1'", [user]);
    }
    const settings = [
      'PORT=5000', 'DB_HOST=' + host, 'DB_PORT=' + port, 'DB_NAME=student_api_assignment',
      'DB_USER=' + user, 'DB_PASSWORD=' + password, 'JWT_SECRET=' + secret, ''
    ];
    fs.writeFileSync('.env', settings.join('\n'), { flag: 'wx', mode: 0o600 });
    console.log('Database, local app user and .env created. Keep .env private.');
  } finally {
    await db.end();
  }
}

setup().catch(error => {
  const messages = {
    ECONNREFUSED: 'Start the MySQL service and check the port.',
    ER_ACCESS_DENIED_ERROR: 'Check your local MySQL root password.',
    ER_DBACCESS_DENIED_ERROR: 'Use the manual database setup in README.md.'
  };
  console.error('Setup failed:', error.code || error.name, messages[error.code] || 'See README.md.');
  process.exitCode = 1;
});
