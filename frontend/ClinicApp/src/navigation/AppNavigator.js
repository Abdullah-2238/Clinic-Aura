import React from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import useAuth from '../hooks/useAuth';

// Auth Screens
import LoginScreen from '../screens/Auth/LoginScreen';
import RegisterScreen from '../screens/Auth/RegisterScreen';
import ForgotPasswordScreen from '../screens/Auth/ForgotPassword';

// Patient Screens
import PatientDashboard from '../screens/Patient/PatientDashboard';
import BookAppointment from '../screens/Patient/BookAppointment';
import MyAppointments from '../screens/Patient/MyAppointments';
import MedicalHistory from '../screens/Patient/MedicalHistory';

// Doctor Screens
import DoctorDashboard from '../screens/Doctor/DoctorDashboard';
import DoctorAppointments from '../screens/Doctor/DoctorAppointments';
import DoctorProfile from '../screens/Doctor/DoctorProfile';
import AddMedicalRecord from '../screens/Doctor/AddMedicalRecord';
import PrescriptionScreen from '../screens/Doctor/PrescriptionScreen';
import StartSession from '../screens/Doctor/StartSession';
import AppointmentHistory from '../screens/Doctor/AppointmentHistory';

// Admin Screens
import AdminDashboard from '../screens/Admin/AdminDashboard';
import AdminAppointments from '../screens/Admin/AdminAppointments';
import AdminSessions from '../screens/Admin/AdminSessions';
import AdminSessionDetails from '../screens/Admin/AdminSessionDetails';
import ManageDoctors from '../screens/Admin/ManageDoctors';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

// --- Auth Stack ---
const AuthNavigator = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name="Login" component={LoginScreen} />
    <Stack.Screen name="Register" component={RegisterScreen} />
    <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
  </Stack.Navigator>
);

// --- Patient Stack & Tabs ---
const PatientTabNavigator = () => (
  <Tab.Navigator
    screenOptions={{
      headerShown: false,
      tabBarActiveTintColor: '#2563EB',
      tabBarInactiveTintColor: '#64748B',
      tabBarLabelStyle: { fontSize: 12, fontWeight: '600', paddingBottom: 4 },
      tabBarStyle: { height: 56, paddingTop: 4 },
      lazy: true,
    }}
  >
    <Tab.Screen
      name="DoctorsTab"
      component={PatientDashboard}
      options={{ tabBarLabel: 'Find Doctors' }}
    />
    <Tab.Screen
      name="MyAppointmentsTab"
      component={MyAppointments}
      options={{ tabBarLabel: 'My Visits' }}
    />
    <Tab.Screen
      name="MedicalHistoryTab"
      component={MedicalHistory}
      options={{ tabBarLabel: 'History' }}
    />
  </Tab.Navigator>
);

const PatientNavigator = () => (
  <Stack.Navigator screenOptions={{ headerBackTitleVisible: false }}>
    <Stack.Screen
      name="PatientTabs"
      component={PatientTabNavigator}
      options={{ headerShown: false }}
    />
    <Stack.Screen
      name="BookAppointment"
      component={BookAppointment}
      options={{ title: 'Schedule Visit' }}
    />
  </Stack.Navigator>
);

// --- Doctor Stack & Tabs ---
const DoctorTabNavigator = () => (
  <Tab.Navigator
    screenOptions={{
      headerShown: false,
      tabBarActiveTintColor: '#2563EB',
      tabBarInactiveTintColor: '#64748B',
      tabBarLabelStyle: { fontSize: 12, fontWeight: '600', paddingBottom: 4 },
      tabBarStyle: { height: 56, paddingTop: 4 },
      lazy: true,
    }}
  >
    <Tab.Screen
      name="DoctorHome"
      component={DoctorDashboard}
      options={{ tabBarLabel: 'Dashboard' }}
    />
    <Tab.Screen
      name="DoctorAppointments"
      component={DoctorAppointments}
      options={{ tabBarLabel: 'Queue' }}
    />
    <Tab.Screen
      name="AppointmentHistory"
      component={AppointmentHistory}
      options={{ tabBarLabel: 'History' }}
    />
    <Tab.Screen
      name="DoctorProfile"
      component={DoctorProfile}
      options={{ tabBarLabel: 'Profile' }}
    />
  </Tab.Navigator>
);

const DoctorNavigator = () => (
  <Stack.Navigator screenOptions={{ headerBackTitleVisible: false }}>
    <Stack.Screen
      name="DoctorTabs"
      component={DoctorTabNavigator}
      options={{ headerShown: false }}
    />
    <Stack.Screen
      name="StartSession"
      component={StartSession}
      options={{ title: 'Clinic Session Gate' }}
    />
    <Stack.Screen
      name="AddMedicalRecord"
      component={AddMedicalRecord}
      options={{ title: 'Consultation & Rx' }}
    />
    <Stack.Screen
      name="PrescriptionScreen"
      component={PrescriptionScreen}
      options={{ title: 'Prescription' }}
    />
  </Stack.Navigator>
);

// --- Admin Stack & Tabs ---
const AdminTabNavigator = () => (
  <Tab.Navigator
    screenOptions={{
      headerShown: false,
      tabBarActiveTintColor: '#2563EB',
      tabBarInactiveTintColor: '#64748B',
      tabBarLabelStyle: { fontSize: 12, fontWeight: '600', paddingBottom: 4 },
      tabBarStyle: { height: 56, paddingTop: 4 },
      lazy: true,
    }}
  >
    <Tab.Screen
      name="AdminHome"
      component={AdminDashboard}
      options={{ tabBarLabel: 'Overview' }}
    />
    <Tab.Screen
      name="AdminSessions"
      component={AdminSessions}
      options={{ tabBarLabel: 'Sessions' }}
    />
    <Tab.Screen
      name="AdminAppointments"
      component={AdminAppointments}
      options={{ tabBarLabel: 'Appointments' }}
    />
    <Tab.Screen
      name="ManageDoctors"
      component={ManageDoctors}
      options={{ tabBarLabel: 'Doctors' }}
    />
  </Tab.Navigator>
);

const AdminNavigator = () => (
  <Stack.Navigator screenOptions={{ headerBackTitleVisible: false }}>
    <Stack.Screen
      name="AdminTabs"
      component={AdminTabNavigator}
      options={{ headerShown: false }}
    />
    <Stack.Screen
      name="AdminSessionDetails"
      component={AdminSessionDetails}
      options={{ title: 'Session Details' }}
    />
  </Stack.Navigator>
);

// --- Root Navigator ---
const AppNavigator = () => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#2563EB" />
      </View>
    );
  }

  return (
    <NavigationContainer>
      {!user ? (
        <AuthNavigator />
      ) : user.role === 'doctor' ? (
        <DoctorNavigator />
      ) : user.role === 'admin' ? (
        <AdminNavigator />
      ) : (
        <PatientNavigator />
      )}
    </NavigationContainer>
  );
};

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
  },
});

export default AppNavigator;
