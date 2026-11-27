const express = require('express');
const router = express.Router();
const { protect, authorizeRoles } = require('../middleware/authMiddleware');
const {
  bookAppointment,
  getMyAppointments,
  getDoctorActiveDays,
  getAllAppointments,
  startAppointment,
  cancelAppointment,
  relocateAppointment,
} = require('../controllers/appointmentController');

router.use(protect);

router.post('/', authorizeRoles('patient'), bookAppointment);
router.get('/my', authorizeRoles('patient', 'doctor'), getMyAppointments);
router.get('/doctor-active-days', authorizeRoles('doctor', 'admin'), getDoctorActiveDays);
router.get('/', authorizeRoles('admin'), getAllAppointments);

router.post('/:id/start', authorizeRoles('doctor'), startAppointment);
router.patch('/:id/cancel', authorizeRoles('doctor', 'admin', 'patient'), cancelAppointment);
router.post('/:id/relocate', authorizeRoles('admin'), relocateAppointment);

module.exports = router;
