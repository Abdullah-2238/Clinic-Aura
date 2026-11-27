const Session = require('../models/Session');
const Appointment = require('../models/Appointment');
const User = require('../models/User');

// Helper: check if session can be started right now
const checkSessionTimeEligibility = (sessionDate, timeSlot) => {
  const [startTimeStr] = timeSlot.split('-').map((s) => s.trim());
  const match = startTimeStr.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!match) return { eligible: true }; // Fallback

  let [, hours, minutes, modifier] = match;
  hours = parseInt(hours, 10);
  minutes = parseInt(minutes, 10);
  if (modifier.toUpperCase() === 'PM' && hours < 12) hours += 12;
  if (modifier.toUpperCase() === 'AM' && hours === 12) hours = 0;

  const sessionStart = new Date(sessionDate);
  sessionStart.setHours(hours, minutes, 0, 0);

  const now = new Date();
  const sessionDayStr = sessionStart.toISOString().split('T')[0];
  const todayStr = now.toISOString().split('T')[0];

  if (sessionDayStr !== todayStr) {
    return {
      eligible: false,
      message: `Session can only be started on its scheduled date (${sessionDayStr}). Today is ${todayStr}.`,
    };
  }

  // Doctor must wait until the shift time arrives (allow 15 mins early leeway)
  const earliestAllowed = new Date(sessionStart.getTime() - 15 * 60 * 1000);
  if (now < earliestAllowed) {
    return {
      eligible: false,
      message: `Session cannot be started before its start time (${startTimeStr}).`,
    };
  }

  return { eligible: true };
};

// GET /api/sessions/my — doctor's sessions
exports.getMySessions = async (req, res) => {
  try {
    const { date, status } = req.query;
    const filter = { doctor: req.user._id };
    if (status) filter.status = status;
    if (date) {
      const dStr = new Date(date).toISOString().split('T')[0];
      filter.date = new Date(dStr);
    }

    const sessions = await Session.find(filter)
      .populate('currentAppointment')
      .sort({ date: -1 })
      .lean();

    res.json(sessions);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/sessions — admin overview of sessions (ongoing, today, upcoming)
exports.getAllSessions = async (req, res) => {
  try {
    const { date, status, doctor } = req.query;
    const filter = {};
    if (status) filter.status = status;
    if (doctor) filter.doctor = doctor;
    if (date) {
      const dStr = new Date(date).toISOString().split('T')[0];
      filter.date = new Date(dStr);
    }

    const sessions = await Session.find(filter)
      .populate('doctor', 'name specialization phone')
      .populate({
        path: 'currentAppointment',
        populate: { path: 'patient', select: 'name phone' },
      })
      .sort({ date: 1 })
      .lean();

    res.json(sessions);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/sessions/:id/details — session details with all its appointments
exports.getSessionDetails = async (req, res) => {
  try {
    const session = await Session.findById(req.params.id)
      .populate('doctor', 'name specialization phone')
      .populate('currentAppointment')
      .lean();

    if (!session) return res.status(404).json({ message: 'Session not found' });

    // Fetch all appointments for this session's doctor, date, and slot
    const appointments = await Appointment.find({
      doctor: session.doctor._id,
      date: session.date,
      timeSlot: session.timeSlot,
    })
      .populate('patient', 'name phone email')
      .sort({ queueNumber: 1 })
      .lean();

    res.json({ session, appointments });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// POST /api/sessions/start — Doctor starts session
exports.startSession = async (req, res) => {
  try {
    const { date, timeSlot } = req.body;
    if (!date || !timeSlot) {
      return res.status(400).json({ message: 'Date and timeSlot are required to start a session' });
    }

    const targetDate = new Date(new Date(date).toISOString().split('T')[0]);

    // Enforce date & time start rule
    const eligibility = checkSessionTimeEligibility(targetDate, timeSlot);
    if (!eligibility.eligible) {
      return res.status(400).json({ message: eligibility.message });
    }

    let session = await Session.findOne({
      doctor: req.user._id,
      date: targetDate,
      timeSlot,
    });

    if (!session) {
      session = new Session({
        doctor: req.user._id,
        date: targetDate,
        timeSlot,
        status: 'active',
        startedAt: new Date(),
      });
    } else {
      if (session.status === 'completed') {
        return res.status(400).json({ message: 'This session has already been completed' });
      }
      if (session.status === 'cancelled') {
        return res.status(400).json({ message: 'This session was cancelled' });
      }
      session.status = 'active';
      session.startedAt = session.startedAt || new Date();
    }

    await session.save();
    res.json(session);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// POST /api/sessions/:id/complete — Doctor completes session
exports.completeSession = async (req, res) => {
  try {
    const session = await Session.findById(req.params.id);
    if (!session) return res.status(404).json({ message: 'Session not found' });

    if (session.doctor.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized' });
    }

    session.status = 'completed';
    session.completedAt = new Date();
    session.currentAppointment = undefined;
    await session.save();

    res.json(session);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// POST /api/sessions/:id/cancel — Admin or Doctor cancels session with mandatory reason
exports.cancelSession = async (req, res) => {
  try {
    const { reason, relocateToDate, relocateToSlot } = req.body;
    if (!reason || !reason.trim()) {
      return res.status(400).json({ message: 'A reason for cancelling the session is required' });
    }

    const session = await Session.findById(req.params.id);
    if (!session) return res.status(404).json({ message: 'Session not found' });

    session.status = 'cancelled';
    session.cancelledAt = new Date();
    session.cancellationReason = reason.trim();
    session.currentAppointment = undefined;
    await session.save();

    // If relocation date and slot are provided, relocate pending/confirmed appointments
    let relocatedCount = 0;
    if (relocateToDate && relocateToSlot) {
      const appointments = await Appointment.find({
        doctor: session.doctor,
        date: session.date,
        timeSlot: session.timeSlot,
        status: { $in: ['confirmed', 'in_progress'] },
      });

      const newDateNorm = new Date(new Date(relocateToDate).toISOString().split('T')[0]);

      for (let i = 0; i < appointments.length; i++) {
        const app = appointments[i];
        const existingCount = await Appointment.countDocuments({
          doctor: session.doctor,
          date: newDateNorm,
          timeSlot: relocateToSlot,
        });

        app.date = newDateNorm;
        app.timeSlot = relocateToSlot;
        app.queueNumber = existingCount + 1;
        app.status = 'confirmed';
        await app.save();
        relocatedCount++;
      }
    } else {
      // Cancel appointments with session cancellation note if not relocated
      await Appointment.updateMany(
        {
          doctor: session.doctor,
          date: session.date,
          timeSlot: session.timeSlot,
          status: { $in: ['confirmed', 'in_progress'] },
        },
        {
          status: 'cancelled',
          cancellationReason: `Session cancelled: ${reason.trim()}`,
          cancelledBy: req.user.role,
        }
      );
    }

    res.json({ session, relocatedCount });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
