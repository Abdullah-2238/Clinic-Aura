const User = require('../models/User');

// GET /api/users/doctors — paginated, with optional search
exports.getDoctors = async (req, res) => {
  try {
    let { page = 1, limit = 20, search } = req.query;
    page = parseInt(page);
    limit = Math.min(parseInt(limit) || 20, 50);
    const skip = (page - 1) * limit;

    const filter = { role: 'doctor' };
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { specialization: { $regex: search, $options: 'i' } },
      ];
    }

    const [data, total] = await Promise.all([
      User.find(filter)
        .select('name email specialization qualification profilePic availableDays shiftSlots disabledDates phone')
        .skip(skip)
        .limit(limit)
        .lean(),
      User.countDocuments(filter),
    ]);

    res.json({ data, page, limit, total });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/users/me
exports.getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('-__v').lean();
    res.json(user);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// PUT /api/users/me — profile update
exports.updateMe = async (req, res) => {
  try {
    const { name, phone, specialization, qualification, availableDays, shiftSlots, profilePic } = req.body;
    const updates = {};

    if (name !== undefined) updates.name = name;
    if (phone !== undefined) updates.phone = phone;
    if (profilePic !== undefined) updates.profilePic = profilePic;

    if (req.user.role === 'doctor') {
      if (specialization !== undefined) updates.specialization = specialization;
      if (qualification !== undefined) updates.qualification = qualification;
      if (availableDays !== undefined) updates.availableDays = availableDays;
      if (shiftSlots !== undefined) {
        // Enforce max 3 shift slots per day
        updates.shiftSlots = Array.isArray(shiftSlots) ? shiftSlots.slice(0, 3) : [];
      }
    }

    const user = await User.findByIdAndUpdate(req.user._id, updates, {
      new: true,
      runValidators: true,
    })
      .select('-__v')
      .lean();

    res.json(user);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// POST /api/users/doctors — admin creates a doctor
exports.createDoctor = async (req, res) => {
  try {
    const { name, email, password, phone, specialization, qualification, availableDays, shiftSlots } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Name, email, and password are required' });
    }

    const existing = await User.findOne({ email }).lean();
    if (existing) {
      return res.status(400).json({ message: 'Email already registered' });
    }

    const doctor = await User.create({
      name,
      email,
      password,
      phone,
      specialization,
      qualification,
      availableDays: availableDays || ['Monday', 'Wednesday', 'Friday'],
      shiftSlots: shiftSlots && shiftSlots.length > 0 ? shiftSlots.slice(0, 3) : ['09:00 AM - 12:00 PM', '04:00 PM - 06:00 PM'],
      role: 'doctor',
    });

    res.status(201).json({
      id: doctor._id,
      name: doctor.name,
      email: doctor.email,
      role: doctor.role,
      specialization: doctor.specialization,
      shiftSlots: doctor.shiftSlots,
      availableDays: doctor.availableDays,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// PUT /api/users/doctors/:id — admin edits a doctor
exports.updateDoctor = async (req, res) => {
  try {
    const { name, phone, specialization, qualification, availableDays, shiftSlots, disabledDates } = req.body;

    const doctor = await User.findOne({ _id: req.params.id, role: 'doctor' });
    if (!doctor) return res.status(404).json({ message: 'Doctor not found' });

    if (name) doctor.name = name;
    if (phone) doctor.phone = phone;
    if (specialization) doctor.specialization = specialization;
    if (qualification) doctor.qualification = qualification;
    if (availableDays) doctor.availableDays = availableDays;
    if (shiftSlots) doctor.shiftSlots = shiftSlots.slice(0, 3);
    if (disabledDates) doctor.disabledDates = disabledDates;

    await doctor.save();

    const result = doctor.toObject();
    delete result.password;
    delete result.__v;
    res.json(result);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// POST /api/users/doctors/:id/toggle-date — admin enables/disables a booking date for doctor
exports.toggleDoctorDate = async (req, res) => {
  try {
    const { date } = req.body;
    if (!date) return res.status(400).json({ message: 'Date (YYYY-MM-DD) is required' });

    const doctor = await User.findOne({ _id: req.params.id, role: 'doctor' });
    if (!doctor) return res.status(404).json({ message: 'Doctor not found' });

    const dateStr = new Date(date).toISOString().split('T')[0];
    const index = doctor.disabledDates.indexOf(dateStr);

    if (index > -1) {
      doctor.disabledDates.splice(index, 1); // Enable date
    } else {
      doctor.disabledDates.push(dateStr); // Disable date
    }

    await doctor.save();
    res.json({ disabledDates: doctor.disabledDates });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// DELETE /api/users/doctors/:id — admin deletes a doctor
exports.deleteDoctor = async (req, res) => {
  try {
    const doctor = await User.findOneAndDelete({ _id: req.params.id, role: 'doctor' });
    if (!doctor) return res.status(404).json({ message: 'Doctor not found' });
    res.json({ message: 'Doctor deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
