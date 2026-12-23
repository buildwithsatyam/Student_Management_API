const express = require('express');
const router = express.Router();
const protect = require('../middleware/auth');
const authorizeRoles = require('../middleware/role');
const {
  createStudent,
  getAllStudents,
  getStudentById,
  updateStudent,
  deleteStudent
} = require('../controllers/studentController');

// Protect all student routes with JWT authentication
router.use(protect);

// GET routes accessible to both admin and student roles
router.get('/', authorizeRoles('admin', 'student'), getAllStudents);
router.get('/:id', authorizeRoles('admin', 'student'), getStudentById);

// POST, PUT, DELETE routes restricted to admin role only
router.post('/', authorizeRoles('admin'), createStudent);
router.put('/:id', authorizeRoles('admin'), updateStudent);
router.delete('/:id', authorizeRoles('admin'), deleteStudent);

module.exports = router;
