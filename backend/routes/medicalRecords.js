const express = require('express');
const router = express.Router();
const { protect, authorizeRoles } = require('../middleware/authMiddleware');
const {
  addRecord,
  getMyRecords,
  getPatientRecords,
} = require('../controllers/medicalRecordController');

// All routes require authentication
router.use(protect);

router.post('/', authorizeRoles('doctor'), addRecord);
router.get('/my', authorizeRoles('patient'), getMyRecords);
router.get('/patient/:id', authorizeRoles('doctor', 'admin'), getPatientRecords);

module.exports = router;
