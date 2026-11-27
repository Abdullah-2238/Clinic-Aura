require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');
const Appointment = require('./models/Appointment');
const Session = require('./models/Session');
const MedicalRecord = require('./models/MedicalRecord');
const connectDB = require('./config/db');

const seedUsers = async () => {
  try {
    await connectDB();

    // Clean previous records
    await User.deleteMany({
      email: { $in: ['admin@clinic.com', 'doctor@clinic.com', 'patient@clinic.com'] },
    });

    const users = [
      {
        name: 'Admin User',
        email: 'admin@clinic.com',
        password: 'admin123',
        role: 'admin',
        phone: '0300-0000001',
      },
      {
        name: 'Dr. Ahmed Khan',
        email: 'doctor@clinic.com',
        password: 'doctor123',
        role: 'doctor',
        phone: '0300-0000002',
        specialization: 'General Physician',
        qualification: 'MBBS, FCPS',
        availableDays: ['Monday', 'Wednesday', 'Friday'],
        shiftSlots: ['09:00 AM - 12:00 PM', '04:00 PM - 06:00 PM'],
        disabledDates: [],
      },
      {
        name: 'Ali Raza',
        email: 'patient@clinic.com',
        password: 'patient123',
        role: 'patient',
        phone: '0300-0000003',
      },
    ];

    for (const u of users) {
      await User.create(u);
    }

    console.log('\n=== Seed Complete ===');
    console.log('Admin   → admin@clinic.com   / admin123');
    console.log('Doctor  → doctor@clinic.com   / doctor123');
    console.log('Patient → patient@clinic.com  / patient123');
    console.log('====================\n');

    process.exit(0);
  } catch (err) {
    console.error('Seed error:', err.message);
    process.exit(1);
  }
};

seedUsers();
