const express = require('express');
const router = express.Router();
const { protect, authorizeRoles } = require('../middleware/authMiddleware');
const {
  getDoctors,
  getMe,
  updateMe,
  createDoctor,
  updateDoctor,
  toggleDoctorDate,
  deleteDoctor,
} = require('../controllers/userController');

router.use(protect);

router.get('/doctors', getDoctors);
router.get('/me', getMe);
router.put('/me', updateMe);

// Admin only
router.post('/doctors', authorizeRoles('admin'), createDoctor);
router.put('/doctors/:id', authorizeRoles('admin'), updateDoctor);
router.post('/doctors/:id/toggle-date', authorizeRoles('admin'), toggleDoctorDate);
router.delete('/doctors/:id', authorizeRoles('admin'), deleteDoctor);

module.exports = router;
