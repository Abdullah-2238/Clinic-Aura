const express = require('express');
const router = express.Router();
const { protect, authorizeRoles } = require('../middleware/authMiddleware');
const {
  getMySessions,
  getAllSessions,
  getSessionDetails,
  startSession,
  completeSession,
  cancelSession,
} = require('../controllers/sessionController');

router.use(protect);

router.get('/my', authorizeRoles('doctor'), getMySessions);
router.get('/', authorizeRoles('admin'), getAllSessions);
router.get('/:id/details', authorizeRoles('doctor', 'admin'), getSessionDetails);

router.post('/start', authorizeRoles('doctor'), startSession);
router.post('/:id/complete', authorizeRoles('doctor', 'admin'), completeSession);
router.post('/:id/cancel', authorizeRoles('doctor', 'admin'), cancelSession);

module.exports = router;
