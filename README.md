# Clinic Aura — Intelligent Clinic & Queue Management System

A high-performance clinic management system designed for outpatient clinics and medical practices, featuring a React Native mobile application for Patients, Doctors, and Administrators, backed by a robust Node.js/Express REST API and MongoDB Atlas.

---

## 🌟 Key Features

### 👤 Patient Portal
- **Current-Month Calendar Booking**: Interactive month calendar restricted strictly to the current calendar month; automatically disables past dates and doctors' off-days.
- **Consultation Shift Ranges**: Flexible shift-range booking (e.g., `09:00 AM - 12:00 PM`, `04:00 PM - 06:00 PM`) instead of rigid time slots.
- **First-Come, First-Served Digital Queue**: Automatic generation of queue token numbers (`Token #1`, `Token #2`, etc.) upon booking with real-time status tracking.
- **Visit History & Records**: Instant access to previous clinical consultations, diagnoses, and digital prescriptions.
- **Optimistic Cancellation**: Instant UI feedback when cancelling booked appointments.

### 🩺 Doctor Portal
- **Session-Gated Consultations**: Gated clinical sessions that can only be activated on scheduled consulting dates when the shift start time has arrived.
- **Strict Queue-Order Serving**: Ensures fair order—doctors must attend, complete, or cancel the current patient before moving to the next token in the queue.
- **Compulsory Clinical Documentation**: Enforces mandatory entry of **Diagnosis** and **Advice/Notes** before an appointment can be finalized. Medications with dosages, frequencies, and durations are optional.
- **Intelligent Day Filtering**: Dynamic appointment list showing relevant consulting dates, filtering out empty days.
- **Customizable Shift Slots**: Doctors can configure up to 3 daily shift time ranges in their profile settings.
- **Consultation History**: Filter past appointments by month and relevant dates.

### 🛡️ Admin Portal
- **Real-Time Clinical Sessions Overview**: Monitor active and upcoming sessions across all clinic doctors, including the patient currently in consultation.
- **Session Cancellation & Patient Relocation**: Ability to cancel a session (e.g. for doctor emergency leave) and automatically relocate all affected appointments to another date and shift slot in the month.
- **Doctor Leave / Date Blackout**: Temporarily block or re-enable appointment bookings for any doctor on specific dates.
- **Multi-Level Audit Filtering**: Audit appointments filtered by Date, Doctor, and Shift Slot with mandatory cancellation reasons.

---

## 🏗️ Architecture & Tech Stack

| Layer | Technology |
|---|---|
| **Mobile Frontend** | React Native 0.74 (CLI), Hermes Engine, JavaScript |
| **Navigation** | React Navigation (Native Stack + Bottom Tabs with lazy loading) |
| **HTTP Client** | Axios with in-memory JWT authorization interceptor and auto-logout |
| **Local Storage** | `@react-native-async-storage/async-storage` (keys: `token`, `user`) |
| **Global State** | React Context (`AuthContext` with memoized state) |
| **Backend API** | Node.js, Express 4, Gzip compression, Helmet security, Request timing logger |
| **Database** | MongoDB Atlas with Mongoose 7/8 (Database: `clinicdb`) |
| **Authentication** | JWT (7-day expiry) + Bcryptjs (10 salt rounds) |

---

## ⚡ Performance Optimizations

Built strictly to guarantee responsiveness and smooth rendering on physical devices:
- **Hermes JS Engine**: Reduced app startup time and lower memory footprint.
- **Virtualized Lists (`FlatList`)**: Implemented across all list views with `removeClippedSubviews`, `initialNumToRender={8}`, `maxToRenderPerBatch={8}`, and `windowSize={5}`.
- **Component Memoization**: List rows wrapped in `React.memo` with stable `useCallback` handlers and `StyleSheet.create`.
- **Search Debouncing**: 300ms debounce on doctor search inputs to prevent excessive network requests.
- **Zero-Await Interceptors**: JWT is maintained in-memory and attached synchronously on every Axios request.
- **Optimized Backend Queries**: Compound indexes on MongoDB collections (`{ doctor: 1, date: 1, timeSlot: 1 }`, `{ patient: 1, createdAt: -1 }`), with `.lean()` and targeted `.select()` on read queries.

---

## 🚀 Getting Started

### Prerequisites
- Node.js (v18+)
- Android Studio & Android SDK (Platform 34, Build-Tools 34.0.0, NDK 26.1+)
- MongoDB Atlas account

---

### 1. Backend Setup

```powershell
cd backend
npm install
```

Configure your environment variables in `backend/.env`:
```env
PORT=5000
MONGO_URI=mongodb://<username>:<password>@<host>:27017/clinicdb?ssl=true&replicaSet=<replica-set>&authSource=admin&retryWrites=true&w=majority
JWT_SECRET=your_jwt_secret_key_here
```

Seed the default accounts:
```powershell
node seed.js
```

Default credentials:
- **Admin**: `admin@clinic.com` / `admin123`
- **Doctor**: `doctor@clinic.com` / `doctor123`
- **Patient**: `patient@clinic.com` / `patient123`

Start the dev server:
```powershell
npm run dev
```

---

### 2. Frontend Setup (React Native)

```powershell
cd frontend/ClinicApp
npm install
```

Connect your Android phone via USB (with **USB Debugging** enabled), and reverse ports:
```powershell
adb reverse tcp:5000 tcp:5000
adb reverse tcp:8081 tcp:8081
```

Start the Metro bundler:
```powershell
npx react-native start
```

In a second terminal, build and run the app:
```powershell
npx react-native run-android
```

---

## 📁 Repository Structure

```
Clinic-App/
├── backend/
│   ├── config/db.js                  # MongoDB connection with pool reuse
│   ├── controllers/
│   │   ├── appointmentController.js  # First-come first-served queue & booking
│   │   ├── auth.js                   # JWT authentication & dev password reset
│   │   ├── medicalRecordController.js# Consultations & prescriptions
│   │   ├── sessionController.js      # Gated doctor sessions & admin relocation
│   │   └── userController.js         # User profiles & doctor management
│   ├── middleware/authMiddleware.js  # JWT validation & role authorization
│   ├── models/
│   │   ├── Appointment.js            # Queue number, doctor, patient, shift slot
│   │   ├── MedicalRecord.js          # Diagnosis, notes, prescription
│   │   ├── Session.js                # Clinical shift session status & current token
│   │   └── User.js                   # Patient, Doctor, Admin schemas
│   ├── routes/                       # Express API route endpoints
│   ├── index.js                      # Express server entry point
│   └── seed.js                       # Test data seeder
└── frontend/
    └── ClinicApp/                    # React Native application root
        └── src/
            ├── api/index.js          # Axios instance with in-memory JWT
            ├── config.js             # API base URL configuration
            ├── components/           # Reusable components (HeaderBar, MonthCalendar)
            ├── context/AuthContext.js# Memoized global authentication context
            ├── hooks/useAuth.js      # Custom auth hook
            ├── navigation/AppNavigator.js # Role-based stack and tab navigators
            └── screens/
                ├── Admin/            # AdminDashboard, AdminSessions, AdminSessionDetails, ManageDoctors, AdminAppointments
                ├── Auth/             # LoginScreen, RegisterScreen, ForgotPassword
                ├── Doctor/           # DoctorDashboard, DoctorAppointments, StartSession, AddMedicalRecord, PrescriptionScreen, DoctorProfile, AppointmentHistory
                └── Patient/          # PatientDashboard, BookAppointment, MyAppointments, MedicalHistory
```

---

## 📜 License
MIT License. Built as an academic semester project for clinic workflow optimization.
