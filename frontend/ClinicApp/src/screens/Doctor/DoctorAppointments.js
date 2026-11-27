import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Modal,
  TextInput,
  ScrollView,
} from 'react-native';
import Toast from 'react-native-toast-message';
import api from '../../api';
import { HeaderBar } from '../../components/HeaderBar';

const DoctorAppointments = ({ navigation }) => {
  const [appointments, setAppointments] = useState([]);
  const [activeDays, setActiveDays] = useState([]);
  const [selectedDate, setSelectedDate] = useState('');
  const [activeSession, setActiveSession] = useState(null);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // Cancel dialog state
  const [cancelModalVisible, setCancelModalVisible] = useState(false);
  const [selectedAppointmentForCancel, setSelectedAppointmentForCancel] = useState(null);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelling, setCancelling] = useState(false);

  // Fetch upcoming dates that have booked appointments
  const fetchActiveDays = useCallback(async () => {
    try {
      const res = await api.get('/appointments/doctor-active-days');
      const dates = res.data || [];
      setActiveDays(dates);

      // Default to the first upcoming relevant consulting date (or today)
      if (dates.length > 0 && !selectedDate) {
        setSelectedDate(dates[0]);
      } else if (!selectedDate) {
        setSelectedDate(new Date().toISOString().split('T')[0]);
      }
    } catch (err) {
      console.warn('Failed to load doctor active days', err);
    }
  }, [selectedDate]);

  // Fetch appointments for selected date
  const fetchAppointments = useCallback(async (dateToFetch, isRefresh = false) => {
    if (!dateToFetch) return;
    try {
      if (!isRefresh) setLoading(true);
      const [appRes, sessionRes] = await Promise.all([
        api.get('/appointments/my', {
          params: { date: dateToFetch, limit: 50 },
        }),
        api.get('/sessions/my', {
          params: { date: dateToFetch },
        }),
      ]);

      setAppointments(appRes.data.data || []);
      const active = (sessionRes.data || []).find((s) => s.status === 'active');
      setActiveSession(active || null);
    } catch (err) {
      console.warn('Doctor appointments error', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchActiveDays();
  }, [fetchActiveDays]);

  useEffect(() => {
    if (selectedDate) {
      fetchAppointments(selectedDate);
    }
  }, [selectedDate, fetchAppointments]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchActiveDays();
    fetchAppointments(selectedDate, true);
  }, [selectedDate, fetchActiveDays, fetchAppointments]);

  // Handle starting appointment in strict queue order
  const handleStartAppointment = async (appointment) => {
    try {
      await api.post(`/appointments/${appointment._id}/start`);
      Toast.show({
        type: 'success',
        text1: 'Appointment Started',
        text2: `Token #${appointment.queueNumber} is now in consultation`,
      });
      // Navigate to consultation record screen immediately
      navigation.navigate('AddMedicalRecord', {
        appointment,
        patient: appointment.patient,
      });
      fetchAppointments(selectedDate);
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Cannot start appointment';
      Toast.show({ type: 'error', text1: 'Action Blocked', text2: msg });
    }
  };

  // Open cancellation dialog
  const openCancelDialog = (appointment) => {
    setSelectedAppointmentForCancel(appointment);
    setCancelReason('');
    setCancelModalVisible(true);
  };

  const handleConfirmCancel = async () => {
    if (!cancelReason.trim()) {
      Toast.show({ type: 'error', text1: 'Required', text2: 'Please provide a reason for cancelling' });
      return;
    }

    try {
      setCancelling(true);
      await api.patch(`/appointments/${selectedAppointmentForCancel._id}/cancel`, {
        reason: cancelReason.trim(),
      });
      Toast.show({ type: 'success', text1: 'Appointment Cancelled' });
      setCancelModalVisible(false);
      fetchAppointments(selectedDate);
    } catch (err) {
      Toast.show({
        type: 'error',
        text1: 'Failed',
        text2: err.response?.data?.message || err.message,
      });
    } finally {
      setCancelling(false);
    }
  };

  // Determine who is next in line
  const nextInQueueId = useMemo(() => {
    const unserved = appointments
      .filter((a) => a.status === 'confirmed')
      .sort((a, b) => a.queueNumber - b.queueNumber);
    return unserved.length > 0 ? unserved[0]._id : null;
  }, [appointments]);

  const ongoingAppointment = useMemo(() => {
    return appointments.find((a) => a.status === 'in_progress');
  }, [appointments]);

  const renderAppointmentItem = ({ item }) => {
    const isOngoing = item.status === 'in_progress';
    const isNext = item._id === nextInQueueId && !ongoingAppointment;
    const isCompleted = item.status === 'completed';
    const isCancelled = item.status === 'cancelled';

    return (
      <View style={[styles.card, isOngoing && styles.cardOngoing]}>
        <View style={styles.topRow}>
          <View style={styles.tokenBox}>
            <Text style={styles.tokenText}>Token #{item.queueNumber}</Text>
          </View>
          <View
            style={[
              styles.badge,
              isOngoing && { backgroundColor: '#FEF3C7' },
              isCompleted && { backgroundColor: '#DBEAFE' },
              isCancelled && { backgroundColor: '#FEE2E2' },
              item.status === 'confirmed' && { backgroundColor: '#D1FAE5' },
            ]}
          >
            <Text
              style={[
                styles.badgeText,
                isOngoing && { color: '#D97706' },
                isCompleted && { color: '#2563EB' },
                isCancelled && { color: '#DC2626' },
                item.status === 'confirmed' && { color: '#059669' },
              ]}
            >
              {isOngoing ? 'IN CONSULTATION' : item.status.toUpperCase()}
            </Text>
          </View>
        </View>

        <Text style={styles.patientName}>{item.patient?.name || 'Patient'}</Text>
        <Text style={styles.patientPhone}>Phone: {item.patient?.phone || 'N/A'}</Text>
        <Text style={styles.slotText}>Shift: {item.timeSlot}</Text>
        {item.reason ? <Text style={styles.reasonText}>Reason: {item.reason}</Text> : null}
        {item.cancellationReason ? (
          <Text style={styles.cancelNote}>Cancellation Note: {item.cancellationReason}</Text>
        ) : null}

        <View style={styles.actionsRow}>
          {isOngoing && (
            <TouchableOpacity
              style={[styles.btn, styles.resumeBtn]}
              onPress={() =>
                navigation.navigate('AddMedicalRecord', {
                  appointment: item,
                  patient: item.patient,
                })
              }
            >
              <Text style={styles.btnText}>Write Diagnosis & Advice</Text>
            </TouchableOpacity>
          )}

          {isNext && (
            <TouchableOpacity
              style={[styles.btn, styles.startBtn]}
              onPress={() => handleStartAppointment(item)}
            >
              <Text style={styles.btnText}>Start Next Patient</Text>
            </TouchableOpacity>
          )}

          {!isCompleted && !isCancelled && (
            <TouchableOpacity
              style={[styles.btn, styles.cancelBtn]}
              onPress={() => openCancelDialog(item)}
            >
              <Text style={[styles.btnText, { color: '#EF4444' }]}>Cancel</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <HeaderBar title="Doctor Appointments" />

      {/* Date selector: only shows dates with actual booked appointments */}
      <View style={styles.dateSelectorContainer}>
        <Text style={styles.selectorLabel}>Active Consulting Days:</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.dateRow}>
          {activeDays.length === 0 ? (
            <View style={styles.noActiveBox}>
              <Text style={styles.noActiveText}>No upcoming appointments booked</Text>
            </View>
          ) : (
            activeDays.map((dStr) => {
              const isSelected = selectedDate === dStr;
              return (
                <TouchableOpacity
                  key={dStr}
                  style={[styles.dateChip, isSelected && styles.dateChipSelected]}
                  onPress={() => setSelectedDate(dStr)}
                >
                  <Text style={[styles.dateChipText, isSelected && styles.dateChipTextSelected]}>
                    {dStr}
                  </Text>
                </TouchableOpacity>
              );
            })
          )}
        </ScrollView>
      </View>

      {/* Session status banner */}
      <View style={[styles.sessionStatusBanner, activeSession ? styles.sessionActive : styles.sessionInactive]}>
        <Text style={styles.sessionStatusText}>
          {activeSession
            ? `🟢 Session Active (${activeSession.timeSlot})`
            : '⚪ No active session for this day. Start session via Start Session screen.'}
        </Text>
      </View>

      <FlatList
        data={appointments}
        keyExtractor={(item) => item._id}
        renderItem={renderAppointmentItem}
        refreshing={refreshing}
        onRefresh={onRefresh}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          !loading && (
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>No appointments for {selectedDate}</Text>
            </View>
          )
        }
      />

      {/* Cancellation Reason Modal */}
      <Modal visible={cancelModalVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>Cancel Appointment</Text>
            <Text style={styles.modalSub}>
              Cancelling Token #{selectedAppointmentForCancel?.queueNumber} ({selectedAppointmentForCancel?.patient?.name})
            </Text>

            <Text style={styles.inputLabel}>Reason for Cancellation *</Text>
            <TextInput
              style={styles.modalInput}
              value={cancelReason}
              onChangeText={setCancelReason}
              placeholder="E.g. Emergency surgery, patient requested cancellation..."
              placeholderTextColor="#888"
              multiline
              numberOfLines={3}
            />

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setCancelModalVisible(false)}
              >
                <Text style={styles.modalCancelText}>Go Back</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalSubmitBtn, cancelling && { opacity: 0.7 }]}
                onPress={handleConfirmCancel}
                disabled={cancelling}
              >
                {cancelling ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.modalSubmitText}>Confirm Cancel</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  dateSelectorContainer: {
    backgroundColor: '#FFFFFF',
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  selectorLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748B',
    marginBottom: 6,
  },
  dateRow: {
    flexDirection: 'row',
    gap: 8,
  },
  dateChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#F8FAFC',
  },
  dateChipSelected: {
    backgroundColor: '#2563EB',
    borderColor: '#2563EB',
  },
  dateChipText: {
    fontSize: 13,
    color: '#334155',
    fontWeight: '600',
  },
  dateChipTextSelected: {
    color: '#FFFFFF',
  },
  noActiveBox: {
    paddingVertical: 4,
  },
  noActiveText: {
    fontSize: 13,
    color: '#94A3B8',
    fontStyle: 'italic',
  },
  sessionStatusBanner: {
    paddingVertical: 8,
    paddingHorizontal: 14,
  },
  sessionActive: {
    backgroundColor: '#ECFDF5',
  },
  sessionInactive: {
    backgroundColor: '#F1F5F9',
  },
  sessionStatusText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#334155',
  },
  list: { padding: 12 },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  cardOngoing: {
    borderColor: '#F59E0B',
    borderWidth: 2,
    backgroundColor: '#FFFBEB',
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  tokenBox: {
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
  },
  tokenText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1E40AF',
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  patientName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
  },
  patientPhone: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 2,
  },
  slotText: {
    fontSize: 13,
    color: '#2563EB',
    marginTop: 2,
    fontWeight: '500',
  },
  reasonText: {
    fontSize: 13,
    color: '#475569',
    marginTop: 4,
    fontStyle: 'italic',
  },
  cancelNote: {
    fontSize: 12,
    color: '#EF4444',
    marginTop: 4,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
  },
  btn: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 6,
    alignItems: 'center',
  },
  startBtn: {
    backgroundColor: '#10B981',
  },
  resumeBtn: {
    backgroundColor: '#F59E0B',
  },
  cancelBtn: {
    backgroundColor: '#FEE2E2',
  },
  btnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },
  emptyContainer: {
    paddingVertical: 50,
    alignItems: 'center',
  },
  emptyText: {
    color: '#64748B',
    fontSize: 15,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: 16,
  },
  modalBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    padding: 18,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0F172A',
  },
  modalSub: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 2,
    marginBottom: 14,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#334155',
    marginBottom: 6,
  },
  modalInput: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    padding: 10,
    fontSize: 14,
    height: 75,
    textAlignVertical: 'top',
    marginBottom: 16,
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
  },
  modalCancelBtn: {
    paddingVertical: 8,
    paddingHorizontal: 14,
  },
  modalCancelText: {
    color: '#64748B',
    fontWeight: '600',
  },
  modalSubmitBtn: {
    backgroundColor: '#EF4444',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 6,
  },
  modalSubmitText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
});

export default DoctorAppointments;
