// Real HTTP requests and real MySQL queries. Each run owns its temporary rows.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { randomUUID } = require('node:crypto');
const { execFileSync } = require('node:child_process');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');
const app = require('../server');
const db = require('../config/db');

const tag = randomUUID();
const password = randomUUID();
const student = { email: 'student-' + tag + '@example.com', password };
const admin = { email: 'admin-' + tag + '@example.com', password };
const city = 'Patna-' + tag;
const department = 'CSE-' + tag;
const records = [
  { name: 'Ananya', age: 18, marks: 75, city, department },
  { name: 'Karan', age: 20, marks: 91.5, city, department },
  { name: 'Meera', age: 22, marks: 80, city: 'Ranchi', department },
  { name: 'Arjun', age: 25, marks: 80, city, department },
  { name: 'Nisha', age: 21, marks: 99, city, department: 'ECE' }
].map((row, i) => ({ ...row, email: i + '-' + tag + '@example.com' }));

let server, url, reader, writer, userId;
const ids = [];
const auth = '/auth/';
const path = '/students';
const byDept = path + '?department=' + department;

before(async () => {
  await db.execute('SELECT id FROM users LIMIT 0');
  server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  url = 'http://127.0.0.1:' + server.address().port + '/api';
});

after(async () => {
  if (server) await new Promise(resolve => server.close(resolve));
  try {
    for (const row of records) await db.execute('DELETE FROM students WHERE email = ?', [row.email]);
    await db.execute('DELETE FROM users WHERE email IN (?,?)', [student.email, admin.email]);
  } finally {
    await db.end();
  }
});

async function request(method, route, status, token, data) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = 'Bearer ' + token;
  const response = await fetch(url + route, {
    method, headers, body: typeof data === 'string' ? data : JSON.stringify(data),
    signal: AbortSignal.timeout(8000)
  });
  const result = await response.json();
  assert.equal(response.status, status, method + ' ' + route + ' returned ' + response.status);
  return result;
}

test('Registration defaults to student even if the body requests admin', async () => {
  const result = await request('POST', auth + 'register', 201, null, { ...student, role: 'admin' });
  assert.equal(result.user.role, 'student');
  assert.equal(result.user.password_hash, undefined);
  userId = result.user.id;
});

test('MySQL stores a bcrypt hash and never the original password', async () => {
  const [rows] = await db.execute('SELECT password_hash FROM users WHERE id = ?', [userId]);
  assert.ok(rows[0].password_hash !== password);
  assert.ok(await bcrypt.compare(password, rows[0].password_hash));
});

test('A duplicate email with different casing returns 409', async () => {
  await request('POST', auth + 'register', 409, null, { ...student, email: student.email.toUpperCase() });
});

test('Invalid email, short password, oversized password and malformed JSON return 400', async () => {
  for (const data of [{ email: 'bad', password }, { ...student, password: 'abc' },
    { ...student, password: 'x'.repeat(73) }, '{"bad":']) {
    await request('POST', auth + 'register', 400, null, data);
  }
});

test('Incorrect password returns 401', async () => {
  await request('POST', auth + 'login', 401, null, { ...student, password: randomUUID() });
});

test('Student login issues a signed one-hour JWT without a password hash', async () => {
  const result = await request('POST', auth + 'login', 200, null, student);
  reader = result.token;
  const payload = jwt.verify(reader, process.env.JWT_SECRET);
  assert.equal(payload.sub, String(userId));
  assert.equal(payload.exp - payload.iat, 3600);
  assert.equal(result.user.password_hash, undefined);
});

test('Missing, invalid and expired tokens return 401', async () => {
  const expired = jwt.sign({ sub: String(userId) }, process.env.JWT_SECRET, { expiresIn: -1 });
  for (const token of [null, 'bad-token', expired]) await request('GET', path, 401, token);
});

test('Local admin command promotes a registered user, who can log in', async () => {
  await request('POST', auth + 'register', 201, null, admin);
  execFileSync(process.execPath, ['scripts/admin.js', admin.email]);
  const result = await request('POST', auth + 'login', 200, null, admin);
  assert.equal(result.user.role, 'admin');
  writer = result.token;
});

test('Admin creates all six fields and receives a unique ID for each record', async () => {
  for (const row of records) {
    const saved = await request('POST', path, 201, writer, row);
    assert.ok(saved.id > 0);
    assert.deepEqual(saved, { id: saved.id, ...row });
    ids.push(saved.id);
  }
  assert.equal(new Set(ids).size, records.length);
});

test('Duplicate student email returns 409', async () => {
  await request('POST', path, 409, writer, records[0]);
});

test('Student cannot add, update or delete a record', async () => {
  await request('POST', path, 403, reader, records[1]);
  await request('PUT', path + '/' + ids[0], 403, reader, { marks: 99 });
  await request('DELETE', path + '/' + ids[0], 403, reader);
});

test('Students can list records and view an individual record', async () => {
  const page = await request('GET', path, 200, reader);
  assert.ok(page.total >= records.length);
  const row = await request('GET', path + '/' + ids[0], 200, reader);
  assert.deepEqual(row, { id: ids[0], ...records[0] });
});

test('City and department filters work alone and together', async () => {
  assert.equal((await request('GET', path + '?city=' + city, 200, reader)).total, 4);
  assert.equal((await request('GET', byDept, 200, reader)).total, 4);
  assert.equal((await request('GET', byDept + '&city=' + city, 200, reader)).total, 3);
});

test('Marks threshold is strict, both age endpoints are inclusive', async () => {
  const page = await request('GET', byDept + '&minMarks=75&minAge=18&maxAge=22', 200, reader);
  assert.deepEqual(page.students.map(s => s.age), [22, 20]);
  assert.equal((await request('GET', byDept + '&minAge=18&maxAge=18', 200, reader)).total, 1);
});

test('Both sort directions preserve a stable order for ties', async () => {
  const asc = await request('GET', byDept + '&sort=asc', 200, reader);
  const desc = await request('GET', byDept + '&sort=desc', 200, writer);
  assert.deepEqual(asc.students.map(s => s.id), [ids[0], ids[2], ids[3], ids[1]]);
  assert.deepEqual(desc.students.map(s => s.id), [ids[1], ids[2], ids[3], ids[0]]);
});

test('Pagination returns filtered totals, distinct pages and an empty last page', async () => {
  const page = await request('GET', byDept + '&page=2&limit=2', 200, reader);
  assert.deepEqual([page.total, page.totalPages, page.page, page.limit], [4, 2, 2, 2]);
  assert.deepEqual(page.students.map(s => s.id), [ids[3], ids[1]]);
  assert.deepEqual((await request('GET', byDept + '&page=3&limit=2', 200, reader)).students, []);
});

test('Invalid pagination, age ranges, repeated fields and sort values return 400', async () => {
  for (const query of ['page=0', 'limit=101', 'minAge=24&maxAge=17', 'minMarks=abc',
    'sort=no', 'city=A&city=B', 'minAge=18.5']) await request('GET', path + '?' + query, 400, reader);
});

test('Invalid names, email, marks, age, missing fields and extra fields return 400', async () => {
  for (const fields of [{ name: ' ' }, { email: 'bad' }, { marks: 101 }, { age: 0 },
    { city: undefined }, { role: 'admin' }]) {
    await request('POST', path, 400, writer, { ...records[0], ...fields });
  }
  await request('PUT', path + '/' + ids[0], 400, writer, {});
  await request('GET', path + '/abc', 400, reader);
});

test('Admin can update one or all fields and students can see the changes', async () => {
  const route = path + '/' + ids[0];
  const partial = await request('PUT', route, 200, writer, { marks: 0 });
  assert.equal(partial.marks, 0);
  assert.equal(partial.city, city);
  const updated = { ...records[0], name: "Asha D'Souza", marks: 100, city: 'Patna' };
  await request('PUT', route, 200, writer, updated);
  assert.deepEqual(await request('GET', route, 200, reader), { id: ids[0], ...updated });
});

test('Deleting a record makes further reads, updates and deletes return 404', async () => {
  const route = path + '/' + ids[0];
  await request('DELETE', route, 200, writer);
  await request('GET', route, 404, reader);
  await request('PUT', route, 404, writer, { marks: 50 });
  await request('DELETE', route, 404, writer);
});

test('Revoking admin rights takes effect even with an existing JWT', async () => {
  await db.execute("UPDATE users SET role = 'student' WHERE email = ?", [admin.email]);
  await request('DELETE', path + '/' + ids[1], 403, writer);
});
