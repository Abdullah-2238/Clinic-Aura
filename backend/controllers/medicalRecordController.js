const MedicalRecord = require('../models/MedicalRecord');
const Appointment = require('../models/Appointment');
const Session = require('../models/Session');

// POST /api/medical-records — doctor completes consultation
// Requirements: diagnosis and notes (advice) are COMPULSORY. Medicine is OPTIONAL.
exports.addRecord = async (req, res) => {
  try {
    const { patient, appointment: appointmentId, diagnosis, notes, prescription } = req.body;

    if (!patient || !diagnosis || !notes) {
      return res.status(400).json({
        message: 'Diagnosis and Advice/Notes are both required before completing an appointment.',
      });
    }

    if (!appointmentId) {
      return res.status(400).json({ message: 'Appointment ID is required' });
    }

    const appointment = await Appointment.findById(appointmentId);
    if (!appointment) return res.status(404).json({ message: 'Appointment not found' });

    // Enforce doctor role and ownership
    if (appointment.doctor.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized for this appointment' });
    }

    // Appointment must be started first!
    if (appointment.status !== 'in_progress') {
      return res.status(400).json({
        message: 'Appointment must be started before it can be completed with a medical record.',
      });
    }

    // Filter valid prescription entries (if any)
    const validPrescriptions = Array.isArray(prescription)
      ? prescription.filter((p) => p.medicine && p.medicine.trim().length > 0)
      : [];

    const record = await MedicalRecord.create({
      patient,
      doctor: req.user._id,
      appointment: appointmentId,
      diagnosis: diagnosis.trim(),
      notes: notes.trim(),
      prescription: validPrescriptions,
    });

    // Mark appointment as completed
    appointment.status = 'completed';
    appointment.completedAt = new Date();
    await appointment.save();

    // Clear currentAppointment on session if this was the active one
    await Session.updateMany(
      { doctor: req.user._id, currentAppointment: appointment._id },
      { $unset: { currentAppointment: 1 } }
    );

    const populated = await MedicalRecord.findById(record._id)
      .populate('doctor', 'name specialization')
      .populate('appointment', 'date timeSlot queueNumber')
      .lean();

    res.status(201).json(populated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/medical-records/my — patient views own history
exports.getMyRecords = async (req, res) => {
  try {
    let { page = 1, limit = 20 } = req.query;
    page = parseInt(page);
    limit = Math.min(parseInt(limit) || 20, 50);
    const skip = (page - 1) * limit;

    const filter = { patient: req.user._id };

    const [data, total] = await Promise.all([
      MedicalRecord.find(filter)
        .populate('doctor', 'name specialization')
        .populate('appointment', 'date timeSlot queueNumber')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      MedicalRecord.countDocuments(filter),
    ]);

    res.json({ data, page, limit, total });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/medical-records/patient/:id — doctor or admin views a patient's records
exports.getPatientRecords = async (req, res) => {
  try {
    let { page = 1, limit = 20 } = req.query;
    page = parseInt(page);
    limit = Math.min(parseInt(limit) || 20, 50);
    const skip = (page - 1) * limit;

    const filter = { patient: req.params.id };

    const [data, total] = await Promise.all([
      MedicalRecord.find(filter)
        .populate('doctor', 'name specialization')
        .populate('appointment', 'date timeSlot queueNumber')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      MedicalRecord.countDocuments(filter),
    ]);

    res.json({ data, page, limit, total });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
