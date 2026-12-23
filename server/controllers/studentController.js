const mongoose = require('mongoose');
const Student = require('../models/Student');

/**
 * Escapes special regex characters in user-supplied query strings.
 */
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * @desc    Create a new student
 * @route   POST /api/students
 * @access  Private (Admin only)
 */
const createStudent = async (req, res, next) => {
  try {
    const { name, email, rollNumber, phone, dateOfBirth, age, marks, city, department } = req.body;

    if (
      name === undefined ||
      email === undefined ||
      rollNumber === undefined ||
      phone === undefined ||
      dateOfBirth === undefined ||
      age === undefined ||
      marks === undefined ||
      city === undefined ||
      department === undefined
    ) {
      return res.status(400).json({
        success: false,
        message: 'All fields (name, email, rollNumber, phone, dateOfBirth, age, marks, city, department) are required.'
      });
    }

    const student = await Student.create({
      name,
      email,
      rollNumber,
      phone,
      dateOfBirth,
      age,
      marks,
      city,
      department
    });

    return res.status(201).json({
      success: true,
      message: 'Student created successfully.',
      data: student
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all students with optional filtering and sorting
 * @route   GET /api/students
 * @access  Private (Admin & Student)
 */
const getAllStudents = async (req, res, next) => {
  try {
    const { city, department, minMarks, minAge, maxAge, sort, search } = req.query;
    const filter = {};

    // Free-text search across name, email, rollNumber, phone, city, department
    if (search !== undefined && String(search).trim() !== '') {
      const term = escapeRegex(String(search).trim());
      const rx = new RegExp(term, 'i');
      filter.$or = [
        { name: rx },
        { email: rx },
        { rollNumber: rx },
        { phone: rx },
        { city: rx },
        { department: rx }
      ];
    }

    // Filter by city (case-insensitive)
    if (city !== undefined && city.trim() !== '') {
      filter.city = new RegExp(`^${escapeRegex(city.trim())}$`, 'i');
    }

    // Filter by department (case-insensitive)
    if (department !== undefined && department.trim() !== '') {
      filter.department = new RegExp(`^${escapeRegex(department.trim())}$`, 'i');
    }

    // Filter by marks greater than minMarks using MongoDB $gt operator
    if (minMarks !== undefined && minMarks !== '') {
      const parsedMinMarks = Number(minMarks);
      if (Number.isNaN(parsedMinMarks)) {
        return res.status(400).json({
          success: false,
          message: 'minMarks must be a valid number.'
        });
      }
      filter.marks = { $gt: parsedMinMarks };
    }

    // Filter by age range using MongoDB $gte and $lte operators
    if (minAge !== undefined || maxAge !== undefined) {
      const ageFilter = {};

      if (minAge !== undefined && minAge !== '') {
        const parsedMinAge = Number(minAge);
        if (Number.isNaN(parsedMinAge)) {
          return res.status(400).json({
            success: false,
            message: 'minAge must be a valid number.'
          });
        }
        ageFilter.$gte = parsedMinAge;
      }

      if (maxAge !== undefined && maxAge !== '') {
        const parsedMaxAge = Number(maxAge);
        if (Number.isNaN(parsedMaxAge)) {
          return res.status(400).json({
            success: false,
            message: 'maxAge must be a valid number.'
          });
        }
        ageFilter.$lte = parsedMaxAge;
      }

      if (Object.keys(ageFilter).length > 0) {
        filter.age = ageFilter;
      }
    }

    // Build sort options for marks
    let sortOption = { createdAt: -1 };
    if (sort !== undefined && sort !== '') {
      const normalizedSort = String(sort).toLowerCase();
      if (normalizedSort === 'asc') {
        sortOption = { marks: 1 };
      } else if (normalizedSort === 'desc') {
        sortOption = { marks: -1 };
      } else {
        return res.status(400).json({
          success: false,
          message: "Invalid sort parameter. Use 'asc' or 'desc'."
        });
      }
    }

    const students = await Student.find(filter).sort(sortOption);

    return res.status(200).json({
      success: true,
      count: students.length,
      data: students
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get a single student by MongoDB ObjectId
 * @route   GET /api/students/:id
 * @access  Private (Admin & Student)
 */
const getStudentById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid student ID format.'
      });
    }

    const student = await Student.findById(id);

    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student not found.'
      });
    }

    return res.status(200).json({
      success: true,
      data: student
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update a student by ID
 * @route   PUT /api/students/:id
 * @access  Private (Admin only)
 */
const updateStudent = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid student ID format.'
      });
    }

    const allowedFields = ['name', 'email', 'rollNumber', 'phone', 'dateOfBirth', 'age', 'marks', 'city', 'department'];
    const updates = {};

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Please provide at least one valid field to update.'
      });
    }

    const updatedStudent = await Student.findByIdAndUpdate(id, updates, {
      new: true,
      runValidators: true
    });

    if (!updatedStudent) {
      return res.status(404).json({
        success: false,
        message: 'Student not found.'
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Student updated successfully.',
      data: updatedStudent
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete a student by ID
 * @route   DELETE /api/students/:id
 * @access  Private (Admin only)
 */
const deleteStudent = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid student ID format.'
      });
    }

    const deletedStudent = await Student.findByIdAndDelete(id);

    if (!deletedStudent) {
      return res.status(404).json({
        success: false,
        message: 'Student not found.'
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Student deleted successfully.',
      data: deletedStudent
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createStudent,
  getAllStudents,
  getStudentById,
  updateStudent,
  deleteStudent
};
