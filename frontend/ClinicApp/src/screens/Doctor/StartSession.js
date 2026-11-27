import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator, Alert, ScrollView } from 'react-native';
import Toast from 'react-native-toast-message';
import api from '../../api';
import useAuth from '../../hooks/useAuth';
import { HeaderBar } from '../../components/HeaderBar';

const StartSession = ({ navigation }) => {
  const { user } = useAuth();
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [starting, setStarting] = useState(false);

  const todayStr = new Date().toISOString().split('T')[0];
  const shiftSlots = user?.shiftSlots && user.shiftSlots.length > 0
    ? user.shiftSlots
    : ['09:00 AM - 12:00 PM', '04:00 PM - 06:00 PM'];

  const fetchTodaySessions = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.get('/sessions/my', { params: { date: todayStr } });
      setSessions(res.data || []);
    } catch (err) {
      console.warn('Fetch today sessions error', err);
    } finally {
      setLoading(false);
    }
  }, [todayStr]);

  useEffect(() => {
    fetchTodaySessions();
  }, [fetchTodaySessions]);

  const handleStartShiftSession = async (slot) => {
    try {
      setStarting(true);
      await api.post('/sessions/start', {
        date: todayStr,
        timeSlot: slot,
      });

      Toast.show({
        type: 'success',
        text1: 'Session Active',
        text2: `Started session for ${slot}`,
      });

      fetchTodaySessions();
      // Redirect to doctor appointments
      navigation.navigate('DoctorAppointments');
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Cannot start session';
      Alert.alert('Session Start Restricted', msg);
    } finally {
      setStarting(false);
    }
  };

  const handleEndSession = async (sessionId) => {
    Alert.alert('End Session', 'Are you sure you want to end this clinical session?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'End Session',
        style: 'destructive',
        onPress: async () => {
          try {
            await api.post(`/sessions/${sessionId}/complete`);
            Toast.show({ type: 'success', text1: 'Session Completed' });
            fetchTodaySessions();
          } catch (err) {
            Toast.show({ type: 'error', text1: 'Error', text2: err.response?.data?.message });
          }
        },
      },
    ]);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <HeaderBar title="Doctor Clinic Session" />

      <View style={styles.banner}>
        <Text style={styles.bannerTitle}>Clinic Session Gate</Text>
        <Text style={styles.bannerSub}>
          Date: {todayStr} • Consulting Doctor: Dr. {user?.name}
        </Text>
      </View>

      <Text style={styles.infoNotice}>
        ℹ️ A session can only be activated on today's date when the shift start time has arrived. Starting a session is required before attending patients.
      </Text>

      <Text style={styles.sectionTitle}>Your Defined Shifts for Today</Text>
      {shiftSlots.map((slot) => {
        const sessionRecord = sessions.find((s) => s.timeSlot === slot);
        const isActive = sessionRecord?.status === 'active';
        const isCompleted = sessionRecord?.status === 'completed';

        return (
          <View key={slot} style={[styles.slotCard, isActive && styles.slotCardActive]}>
            <View style={styles.slotInfo}>
              <Text style={styles.slotTime}>{slot}</Text>
              <Text style={styles.slotStatus}>
                Status: {sessionRecord ? sessionRecord.status.toUpperCase() : 'NOT STARTED'}
              </Text>
            </View>

            {isActive ? (
              <TouchableOpacity
                style={styles.endBtn}
                onPress={() => handleEndSession(sessionRecord._id)}
              >
                <Text style={styles.endBtnText}>End Session</Text>
              </TouchableOpacity>
            ) : isCompleted ? (
              <View style={styles.doneBadge}>
                <Text style={styles.doneText}>Completed</Text>
              </View>
            ) : (
              <TouchableOpacity
                style={[styles.startBtn, starting && { opacity: 0.7 }]}
                disabled={starting}
                onPress={() => handleStartShiftSession(slot)}
              >
                <Text style={styles.startBtnText}>Start Session</Text>
              </TouchableOpacity>
            )}
          </View>
        );
      })}

      <TouchableOpacity
        style={styles.appointmentsShortcut}
        onPress={() => navigation.navigate('DoctorAppointments')}
      >
        <Text style={styles.shortcutText}>Go to Appointments Queue →</Text>
      </TouchableOpacity>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  content: { padding: 16 },
  banner: {
    backgroundColor: '#1E3A8A',
    borderRadius: 8,
    padding: 16,
    marginBottom: 14,
  },
  bannerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  bannerSub: {
    fontSize: 13,
    color: '#93C5FD',
    marginTop: 4,
  },
  infoNotice: {
    fontSize: 13,
    color: '#64748B',
    marginBottom: 18,
    lineHeight: 18,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#334155',
    marginBottom: 12,
  },
  slotCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 8,
    padding: 14,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  slotCardActive: {
    borderColor: '#10B981',
    backgroundColor: '#ECFDF5',
  },
  slotInfo: {
    flex: 1,
  },
  slotTime: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
  },
  slotStatus: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 3,
  },
  startBtn: {
    backgroundColor: '#10B981',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 6,
  },
  startBtnText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 13,
  },
  endBtn: {
    backgroundColor: '#EF4444',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 6,
  },
  endBtnText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 13,
  },
  doneBadge: {
    backgroundColor: '#E2E8F0',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 6,
  },
  doneText: {
    color: '#475569',
    fontSize: 12,
    fontWeight: '600',
  },
  appointmentsShortcut: {
    marginTop: 20,
    alignItems: 'center',
  },
  shortcutText: {
    color: '#2563EB',
    fontSize: 14,
    fontWeight: '600',
  },
});

export default StartSession;
