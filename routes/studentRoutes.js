const router = require('express').Router();
const students = require('../controllers/studentController');
const authenticate = require('../middleware/authMiddleware');
const adminOnly = require('../middleware/roleMiddleware');

router.use(authenticate);
router.get('/', students.list);
router.get('/:id', students.getOne);
router.post('/', adminOnly, students.create);
router.put('/:id', adminOnly, students.update);
router.delete('/:id', adminOnly, students.remove);

module.exports = router;
