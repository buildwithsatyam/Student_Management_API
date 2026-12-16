const db = require('../config/db');
const { invalid, text, emailAddress, number } = require('../utils/validation');

const fields = {
  name: value => text(value, 'Name'),
  email: emailAddress,
  age: value => number(value, 'Age', 1, 120),
  marks: value => number(value, 'Marks', 0, 100, true),
  city: value => text(value, 'City'),
  department: value => text(value, 'Department')
};

function studentData(body, partial = false) {
  if (!body || Array.isArray(body) || typeof body !== 'object' || !Object.keys(body).length) {
    invalid('Send student details as a JSON object.');
  }
  if (Object.keys(body).some(key => !Object.hasOwn(fields, key))) {
    invalid('Use only name, email, age, marks, city and department.');
  }
  const data = {};
  for (const [key, validate] of Object.entries(fields)) {
    if (!partial || Object.hasOwn(body, key)) data[key] = validate(body[key]);
  }
  return data;
}

const studentId = req => number(req.params.id, 'Student ID', 1, 4294967295);
const notFound = res => res.status(404).json({ message: 'Student not found' });

async function create(req, res) {
  const data = studentData(req.body);
  const [result] = await db.execute(
    'INSERT INTO students (name,email,age,marks,city,department) VALUES (?,?,?,?,?,?)',
    [data.name, data.email, data.age, data.marks, data.city, data.department]
  );
  res.status(201).json({ id: result.insertId, ...data });
}

async function getOne(req, res) {
  const [rows] = await db.execute('SELECT * FROM students WHERE id = ?', [studentId(req)]);
  if (!rows.length) return notFound(res);
  res.json(rows[0]);
}

async function update(req, res) {
  const id = studentId(req);
  const changes = studentData(req.body, true);
  // Column names come only from the fixed list above. Values use placeholders.
  const assignments = Object.keys(changes).map(key => key + ' = ?').join(', ');
  const [result] = await db.execute(
    'UPDATE students SET ' + assignments + ' WHERE id = ?', [...Object.values(changes), id]
  );
  if (!result.affectedRows) return notFound(res);
  return getOne(req, res);
}

async function remove(req, res) {
  const [result] = await db.execute('DELETE FROM students WHERE id = ?', [studentId(req)]);
  if (!result.affectedRows) return notFound(res);
  res.json({ message: 'Student deleted' });
}

async function list(req, res) {
  const q = req.query;
  const page = number(q.page ?? '1', 'Page', 1, 1000000);
  const limit = number(q.limit ?? '10', 'Limit', 1, 100);
  const sort = text(q.sort ?? 'asc', 'Sort').toLowerCase();
  if (!['asc', 'desc'].includes(sort)) invalid('Sort must be asc or desc.');

  const filters = [];
  const params = [];
  function add(condition, value) {
    filters.push(condition);
    params.push(value);
  }
  if (q.city !== undefined) add('city = ?', text(q.city, 'City'));
  if (q.department !== undefined) add('department = ?', text(q.department, 'Department'));
  if (q.minMarks !== undefined) add('marks > ?', number(q.minMarks, 'Minimum marks', 0, 100, true));

  const minAge = number(q.minAge ?? '1', 'Minimum age', 1, 120);
  const maxAge = number(q.maxAge ?? '120', 'Maximum age', 1, 120);
  if (minAge > maxAge) invalid('Minimum age cannot exceed maximum age.');
  if (q.minAge !== undefined) add('age >= ?', minAge);
  if (q.maxAge !== undefined) add('age <= ?', maxAge);

  // Both queries use identical filters. The ID breaks ties across pages.
  const where = filters.length ? ' WHERE ' + filters.join(' AND ') : '';
  const order = sort === 'desc' ? 'DESC' : 'ASC';
  const [counts] = await db.execute('SELECT COUNT(*) AS total FROM students' + where, params);
  const total = counts[0].total;
  const [students] = await db.execute(
    'SELECT * FROM students' + where + ' ORDER BY marks ' + order + ', id ASC LIMIT ? OFFSET ?',
    [...params, String(limit), String((page - 1) * limit)]
  );
  res.json({ students, page, limit, total, totalPages: Math.ceil(total / limit) });
}

module.exports = { create, getOne, update, remove, list };
