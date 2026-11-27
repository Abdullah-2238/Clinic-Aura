# Clinic Aura Mobile & Backend Application

A clinic management application built with React Native (CLI), Node.js/Express, and MongoDB Atlas.

## Architecture

- **Backend**: Node.js + Express, Mongoose (MongoDB Atlas), JWT auth, Bcrypt, Helmet, Gzip compression, request timing logger.
- **Frontend**: React Native CLI with Hermes Engine, React Navigation (Stacks + Bottom Tabs), Axios with in-memory token interceptor, AsyncStorage, React-Native-Toast-Message.

---

## 1. Backend Setup & Run

In a PowerShell terminal:

```powershell
cd "d:\Clinic Aura\backend"
npm run dev
```

*Note: The backend runs on `http://localhost:5000` with connected MongoDB Atlas.*

### Seed Test Accounts:
```powershell
node seed.js
```
Seed credentials:
- **Admin**: `admin@clinic.com` / `admin123`
- **Doctor**: `doctor@clinic.com` / `doctor123`
- **Patient**: `patient@clinic.com` / `patient123`

---

## 2. Running on Physical Android Device via USB

1. Connect your Android phone with **USB Debugging** enabled in Developer Options.
2. Verify connection in PowerShell:
   ```powershell
   adb devices
   ```
3. Set up port reverse so your phone routes `localhost:5000` and `localhost:8081` directly to your laptop over USB:
   ```powershell
   adb reverse tcp:5000 tcp:5000
   adb reverse tcp:8081 tcp:8081
   ```
4. Start Metro bundler:
   ```powershell
   cd "d:\Clinic Aura\frontend\ClinicApp"
   npx react-native start
   ```
5. In another terminal, install and launch the app:
   ```powershell
   cd "d:\Clinic Aura\frontend\ClinicApp"
   npx react-native run-android
   ```

---

## 3. Features Implemented

### Patient Role:
- Registration (automatically assigns role `patient`)
- Find doctors with live debounced search (300ms)
- Book appointments by picking date, predefined time slots, and optional visit reason
- View personal appointments and cancel scheduled visits (with optimistic UI updates)
- Access complete medical history and digital prescriptions

### Doctor Role:
- Doctor dashboard with appointments overview and quick access
- View assigned appointments, confirm visits, or cancel
- Start consultation session, submit clinical diagnosis, observations, and structured multi-item prescriptions
- Update profile details and selectable consulting days (`availableDays`)

### Admin Role:
- Clinic system overview (total registered doctors and all appointments)
- Manage doctors: add new doctor accounts, edit profiles, or remove accounts
- Audit all clinic appointments across all doctors and patients

---

## 4. Performance Optimizations (Section 9 Compliance)
- **Hermes Engine**: Enabled in Gradle configuration.
- **In-Memory JWT**: Read directly in Axios request interceptor without awaiting AsyncStorage repeatedly.
- **Virtualized Lists**: FlatList used across all list views with `removeClippedSubviews`, `initialNumToRender`, `windowSize`, and `maxToRenderPerBatch`.
- **Row Memoization**: List items wrapped in `React.memo` with stable callbacks (`useCallback`).
- **Parallel Requests**: `Promise.all` implemented for stats and multi-query requests.
- **Backend Optimizations**: `.lean()` and targeted `.select()` queries, compound indexes on MongoDB collections.
