const Appointment = require('../models/Appointment');
const User = require('../models/User');
const Session = require('../models/Session');

// Helper: parse shift start time (e.g., "04:00 PM - 06:00 PM" -> Date object on targetDate)
const parseShiftStartTime = (targetDate, timeSlot) => {
  const [startTimeStr] = timeSlot.split('-').map((s) => s.trim());
  const match = startTimeStr.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!match) return null;

  let [, hours, minutes, modifier] = match;
  hours = parseInt(hours, 10);
  minutes = parseInt(minutes, 10);
  if (modifier.toUpperCase() === 'PM' && hours < 12) hours += 12;
  if (modifier.toUpperCase() === 'AM' && hours === 12) hours = 0;

  const d = new Date(targetDate);
  d.setHours(hours, minutes, 0, 0);
  return d;
};

// POST /api/appointments — patient books
exports.bookAppointment = async (req, res) => {
  try {
    const { doctor: doctorId, date, timeSlot, reason } = req.body;

    if (!doctorId || !date || !timeSlot) {
      return res.status(400).json({ message: 'Doctor, date, and shift time slot are required' });
    }

    const doctor = await User.findOne({ _id: doctorId, role: 'doctor' }).lean();
    if (!doctor) {
      return res.status(404).json({ message: 'Doctor not found' });
    }

    const bookingDate = new Date(date);
    const bookingDateStr = bookingDate.toISOString().split('T')[0];

    // Check if date is in the doctor's disabled dates (admin blocked)
    if (doctor.disabledDates && doctor.disabledDates.includes(bookingDateStr)) {
      return res.status(400).json({ message: 'The doctor is not available for appointments on this date' });
    }

    // Verify day of the week matches doctor available days
    const daysOfWeek = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const bookingDayName = daysOfWeek[bookingDate.getDay()];
    if (doctor.availableDays && doctor.availableDays.length > 0 && !doctor.availableDays.includes(bookingDayName)) {
      return res.status(400).json({ message: `Doctor is only available on: ${doctor.availableDays.join(', ')}` });
    }

    // Verify current month restriction
    const now = new Date();
    if (
      bookingDate.getFullYear() !== now.getFullYear() ||
      bookingDate.getMonth() !== now.getMonth()
    ) {
      return res.status(400).json({ message: 'Appointments can only be booked within the current month' });
    }

    // Set normalized midnight date for consistent querying
    const normalizedDate = new Date(bookingDateStr);

    // Calculate sequential first-come first-served queue number
    const count = await Appointment.countDocuments({
      doctor: doctorId,
      date: normalizedDate,
      timeSlot,
    });
    const queueNumber = count + 1;

    const appointment = await Appointment.create({
      patient: req.user._id,
      doctor: doctorId,
      date: normalizedDate,
      timeSlot,
      reason,
      queueNumber,
      status: 'confirmed', // confirmed by default
    });

    const populated = await Appointment.findById(appointment._id)
      .populate('doctor', 'name specialization profilePic shiftSlots')
      .populate('patient', 'name email phone')
      .lean();

    res.status(201).json(populated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/appointments/my — patient or doctor appointments
exports.getMyAppointments = async (req, res) => {
  try {
    let { page = 1, limit = 20, status, date } = req.query;
    page = parseInt(page);
    limit = Math.min(parseInt(limit) || 20, 50);
    const skip = (page - 1) * limit;

    const filter =
      req.user.role === 'doctor'
        ? { doctor: req.user._id }
        : { patient: req.user._id };

    if (status) filter.status = status;
    if (date) {
      const dStr = new Date(date).toISOString().split('T')[0];
      filter.date = new Date(dStr);
    }

    const [data, total] = await Promise.all([
      Appointment.find(filter)
        .populate('doctor', 'name specialization profilePic shiftSlots')
        .populate('patient', 'name email phone')
        .sort({ date: -1, queueNumber: 1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Appointment.countDocuments(filter),
    ]);

    res.json({ data, page, limit, total });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/appointments/doctor-active-days — returns upcoming dates with booked appointments for the doctor
exports.getDoctorActiveDays = async (req, res) => {
  try {
    const doctorId = req.user.role === 'doctor' ? req.user._id : req.query.doctorId;
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const appointments = await Appointment.find({
      doctor: doctorId,
      date: { $gte: today },
      status: { $ne: 'cancelled' },
    })
      .select('date')
      .lean();

    const uniqueDates = [
      ...new Set(appointments.map((a) => a.date.toISOString().split('T')[0])),
    ].sort();

    res.json(uniqueDates);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/appointments — admin view with filters
exports.getAllAppointments = async (req, res) => {
  try {
    let { page = 1, limit = 50, date, doctor, timeSlot, status } = req.query;
    page = parseInt(page);
    limit = Math.min(parseInt(limit) || 50, 100);
    const skip = (page - 1) * limit;

    const filter = {};
    if (date) {
      const dStr = new Date(date).toISOString().split('T')[0];
      filter.date = new Date(dStr);
    }
    if (doctor) filter.doctor = doctor;
    if (timeSlot) filter.timeSlot = timeSlot;
    if (status) filter.status = status;

    const [data, total] = await Promise.all([
      Appointment.find(filter)
        .populate('doctor', 'name specialization shiftSlots')
        .populate('patient', 'name email phone')
        .sort({ date: -1, queueNumber: 1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Appointment.countDocuments(filter),
    ]);

    res.json({ data, page, limit, total });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// POST /api/appointments/:id/start — Doctor starts next appointment in queue
exports.startAppointment = async (req, res) => {
  try {
    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) return res.status(404).json({ message: 'Appointment not found' });

    if (req.user.role !== 'doctor' || appointment.doctor.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Only the assigned doctor can start this appointment' });
    }

    // Rule: Must have an active session
    const session = await Session.findOne({
      doctor: req.user._id,
      date: appointment.date,
      timeSlot: appointment.timeSlot,
      status: 'active',
    });
    if (!session) {
      return res.status(400).json({ message: 'You must start the session before starting any appointments' });
    }

    // Rule: Doctor cannot jump the queue! Check for any earlier uncompleted/uncancelled appointments
    const earlierUnfinished = await Appointment.findOne({
      doctor: req.user._id,
      date: appointment.date,
      timeSlot: appointment.timeSlot,
      queueNumber: { $lt: appointment.queueNumber },
      status: { $in: ['confirmed', 'in_progress'] },
    }).lean();

    if (earlierUnfinished) {
      return res.status(400).json({
        message: `Queue restriction: You must complete or cancel Token #${earlierUnfinished.queueNumber} before proceeding to Token #${appointment.queueNumber}`,
      });
    }

    // Check if another appointment is currently in progress
    const ongoing = await Appointment.findOne({
      doctor: req.user._id,
      date: appointment.date,
      timeSlot: appointment.timeSlot,
      status: 'in_progress',
      _id: { $ne: appointment._id },
    }).lean();

    if (ongoing) {
      return res.status(400).json({
        message: `Token #${ongoing.queueNumber} is currently in progress. Complete or cancel it first.`,
      });
    }

    appointment.status = 'in_progress';
    appointment.startedAt = new Date();
    await appointment.save();

    session.currentAppointment = appointment._id;
    await session.save();

    const populated = await Appointment.findById(appointment._id)
      .populate('doctor', 'name specialization')
      .populate('patient', 'name email phone')
      .lean();

    res.json(populated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// PATCH /api/appointments/:id/cancel — cancellation with mandatory reason
exports.cancelAppointment = async (req, res) => {
  try {
    const { reason } = req.body;
    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) return res.status(404).json({ message: 'Appointment not found' });

    // Patients, doctors, and admins can cancel
    if (req.user.role === 'patient') {
      if (appointment.patient.toString() !== req.user._id.toString()) {
        return res.status(403).json({ message: 'You can only cancel your own appointment' });
      }
    } else if (req.user.role === 'doctor') {
      if (appointment.doctor.toString() !== req.user._id.toString()) {
        return res.status(403).json({ message: 'You can only cancel appointments assigned to you' });
      }
      if (!reason || !reason.trim()) {
        return res.status(400).json({ message: 'Doctor must provide a reason for cancellation' });
      }
    } else if (req.user.role === 'admin') {
      if (!reason || !reason.trim()) {
        return res.status(400).json({ message: 'Admin must provide a reason for cancellation' });
      }
    }

    appointment.status = 'cancelled';
    appointment.cancellationReason = reason ? reason.trim() : 'Cancelled by patient';
    appointment.cancelledBy = req.user.role;
    await appointment.save();

    // Clear session currentAppointment if this was ongoing
    await Session.updateMany(
      { currentAppointment: appointment._id },
      { $unset: { currentAppointment: 1 } }
    );

    const populated = await Appointment.findById(appointment._id)
      .populate('doctor', 'name specialization')
      .populate('patient', 'name email phone')
      .lean();

    res.json(populated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// POST /api/appointments/:id/relocate — Admin relocates an appointment to a new date/slot
exports.relocateAppointment = async (req, res) => {
  try {
    const { newDate, newTimeSlot } = req.body;
    if (!newDate || !newTimeSlot) {
      return res.status(400).json({ message: 'New date and shift time slot are required' });
    }

    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) return res.status(404).json({ message: 'Appointment not found' });

    const targetDate = new Date(new Date(newDate).toISOString().split('T')[0]);

    // Calculate new queue number in destination slot
    const count = await Appointment.countDocuments({
      doctor: appointment.doctor,
      date: targetDate,
      timeSlot: newTimeSlot,
    });

    appointment.date = targetDate;
    appointment.timeSlot = newTimeSlot;
    appointment.queueNumber = count + 1;
    appointment.status = 'confirmed';
    appointment.cancellationReason = undefined;
    await appointment.save();

    const populated = await Appointment.findById(appointment._id)
      .populate('doctor', 'name specialization shiftSlots')
      .populate('patient', 'name email phone')
      .lean();

    res.json(populated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
