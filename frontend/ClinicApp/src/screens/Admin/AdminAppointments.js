import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  FlatList,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Modal,
  ScrollView,
} from 'react-native';
import Toast from 'react-native-toast-message';
import api from '../../api';
import { HeaderBar } from '../../components/HeaderBar';

const AdminAppointments = () => {
  const [appointments, setAppointments] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // Filter 1: By Date
  const todayStr = new Date().toISOString().split('T')[0];
  const [filterDate, setFilterDate] = useState(todayStr);

  // Filter 2: By Selected Doctor
  const [selectedDoctorId, setSelectedDoctorId] = useState('ALL');

  // Filter 3: By Slot
  const [selectedSlot, setSelectedSlot] = useState('ALL');

  // Cancellation modal
  const [cancelModalVisible, setCancelModalVisible] = useState(false);
  const [selectedAppointment, setSelectedAppointment] = useState(null);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelling, setCancelling] = useState(false);

  const fetchDoctors = useCallback(async () => {
    try {
      const res = await api.get('/users/doctors', { params: { limit: 50 } });
      setDoctors(res.data.data || []);
    } catch (err) {
      console.warn('Admin fetch doctors error', err);
    }
  }, []);

  const fetchAppointments = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.get('/appointments', {
        params: {
          date: filterDate || undefined,
          doctor: selectedDoctorId !== 'ALL' ? selectedDoctorId : undefined,
          timeSlot: selectedSlot !== 'ALL' ? selectedSlot : undefined,
          limit: 100,
        },
      });
      setAppointments(res.data.data || []);
    } catch (err) {
      console.warn('Admin appointments fetch error', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [filterDate, selectedDoctorId, selectedSlot]);

  useEffect(() => {
    fetchDoctors();
  }, [fetchDoctors]);

  useEffect(() => {
    fetchAppointments();
  }, [fetchAppointments]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchAppointments();
  }, [fetchAppointments]);

  // Doctors who have appointments on this date
  const availableDoctorChips = useMemo(() => {
    const list = doctors.map((d) => ({ id: d._id, name: d.name, shiftSlots: d.shiftSlots }));
    return [{ id: 'ALL', name: 'All Doctors' }, ...list];
  }, [doctors]);

  // Slots for selected doctor (or common slots)
  const availableSlots = useMemo(() => {
    if (selectedDoctorId === 'ALL') {
      return ['ALL'];
    }
    const doc = doctors.find((d) => d._id === selectedDoctorId);
    return ['ALL', ...(doc?.shiftSlots || [])];
  }, [selectedDoctorId, doctors]);

  const openCancelModal = (appointment) => {
    setSelectedAppointment(appointment);
    setCancelReason('');
    setCancelModalVisible(true);
  };

  const handleConfirmCancel = async () => {
    if (!cancelReason.trim()) {
      Toast.show({ type: 'error', text1: 'Required', text2: 'Please provide a cancellation reason' });
      return;
    }

    try {
      setCancelling(true);
      await api.patch(`/appointments/${selectedAppointment._id}/cancel`, {
        reason: cancelReason.trim(),
      });
      Toast.show({ type: 'success', text1: 'Appointment Cancelled' });
      setCancelModalVisible(false);
      fetchAppointments();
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

  const renderItem = ({ item }) => {
    const statusColor = {
      confirmed: '#10B981',
      in_progress: '#F59E0B',
      completed: '#3B82F6',
      cancelled: '#EF4444',
    }[item.status] || '#64748B';

    return (
      <View style={styles.card}>
        <View style={styles.top}>
          <Text style={styles.token}>Token #{item.queueNumber}</Text>
          <View style={[styles.badge, { backgroundColor: statusColor + '20' }]}>
            <Text style={[styles.badgeText, { color: statusColor }]}>{item.status.toUpperCase()}</Text>
          </View>
        </View>

        <Text style={styles.patient}>Patient: {item.patient?.name || 'Unknown'}</Text>
        <Text style={styles.doctor}>Doctor: Dr. {item.doctor?.name || 'Unknown'}</Text>
        <Text style={styles.meta}>
          📅 {item.date.split('T')[0]} | ⏰ {item.timeSlot}
        </Text>
        {item.reason ? <Text style={styles.reason}>Note: {item.reason}</Text> : null}
        {item.cancellationReason ? (
          <Text style={styles.cancelNote}>Cancelled: {item.cancellationReason}</Text>
        ) : null}

        {item.status !== 'cancelled' && item.status !== 'completed' && (
          <TouchableOpacity
            style={styles.cancelBtn}
            onPress={() => openCancelModal(item)}
          >
            <Text style={styles.cancelBtnText}>Cancel as Admin</Text>
          </TouchableOpacity>
        )}
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <HeaderBar title="Audit All Appointments" />

      {/* Filter 1: Date Filter */}
      <View style={styles.filterRow}>
        <Text style={styles.filterLabel}>Date (YYYY-MM-DD):</Text>
        <TextInput
          style={styles.dateInput}
          value={filterDate}
          onChangeText={setFilterDate}
          placeholder="YYYY-MM-DD"
        />
      </View>

      {/* Filter 2: Doctor filter */}
      <View style={styles.chipBar}>
        <Text style={styles.filterLabel}>Filter by Doctor:</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipScroll}>
          {availableDoctorChips.map((d) => {
            const isSelected = selectedDoctorId === d.id;
            return (
              <TouchableOpacity
                key={d.id}
                style={[styles.chip, isSelected && styles.chipActive]}
                onPress={() => {
                  setSelectedDoctorId(d.id);
                  setSelectedSlot('ALL');
                }}
              >
                <Text style={[styles.chipText, isSelected && styles.chipTextActive]}>{d.name}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Filter 3: Slot filter (if doctor selected) */}
      {selectedDoctorId !== 'ALL' && availableSlots.length > 1 && (
        <View style={styles.chipBar}>
          <Text style={styles.filterLabel}>Filter by Shift Slot:</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipScroll}>
            {availableSlots.map((slot) => {
              const isSelected = selectedSlot === slot;
              return (
                <TouchableOpacity
                  key={slot}
                  style={[styles.chip, isSelected && styles.chipActive]}
                  onPress={() => setSelectedSlot(slot)}
                >
                  <Text style={[styles.chipText, isSelected && styles.chipTextActive]}>{slot}</Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      )}

      <FlatList
        data={appointments}
        keyExtractor={(item) => item._id}
        renderItem={renderItem}
        refreshing={refreshing}
        onRefresh={onRefresh}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          !loading && (
            <View style={styles.empty}>
              <Text style={styles.emptyText}>No appointments matching the selected filters</Text>
            </View>
          )
        }
      />

      {/* Admin Cancellation Modal */}
      <Modal visible={cancelModalVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>Admin Cancel Appointment</Text>
            <Text style={styles.modalSub}>
              Token #{selectedAppointment?.queueNumber} ({selectedAppointment?.patient?.name})
            </Text>

            <Text style={styles.filterLabel}>Reason for Cancellation * (Mandatory)</Text>
            <TextInput
              style={styles.modalArea}
              value={cancelReason}
              onChangeText={setCancelReason}
              placeholder="State reason for cancelling this appointment..."
              multiline
              numberOfLines={3}
            />

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalBack}
                onPress={() => setCancelModalVisible(false)}
              >
                <Text style={styles.backText}>Back</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalConfirm, cancelling && { opacity: 0.7 }]}
                disabled={cancelling}
                onPress={handleConfirmCancel}
              >
                {cancelling ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.confirmText}>Cancel Appointment</Text>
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
  filterRow: {
    backgroundColor: '#FFFFFF',
    padding: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  filterLabel: { fontSize: 12, fontWeight: '700', color: '#475569' },
  dateInput: {
    flex: 1,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
    fontSize: 13,
  },
  chipBar: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  chipScroll: { flexDirection: 'row', gap: 6, marginTop: 4 },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  chipActive: { backgroundColor: '#2563EB', borderColor: '#2563EB' },
  chipText: { fontSize: 12, color: '#334155', fontWeight: '500' },
  chipTextActive: { color: '#FFFFFF', fontWeight: '700' },
  list: { padding: 12 },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  token: { fontSize: 13, fontWeight: '700', color: '#1E40AF' },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 4 },
  badgeText: { fontSize: 11, fontWeight: '700' },
  patient: { fontSize: 15, fontWeight: '700', color: '#0F172A', marginTop: 4 },
  doctor: { fontSize: 13, color: '#2563EB', marginTop: 2 },
  meta: { fontSize: 12, color: '#64748B', marginTop: 3 },
  reason: { fontSize: 12, color: '#475569', marginTop: 4, fontStyle: 'italic' },
  cancelNote: { fontSize: 12, color: '#EF4444', marginTop: 4 },
  cancelBtn: {
    marginTop: 10,
    paddingVertical: 6,
    alignItems: 'center',
    backgroundColor: '#FEE2E2',
    borderRadius: 6,
  },
  cancelBtnText: { color: '#DC2626', fontSize: 12, fontWeight: '600' },
  empty: { paddingVertical: 40, alignItems: 'center' },
  emptyText: { color: '#64748B', fontSize: 14 },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: 16,
  },
  modalBox: { backgroundColor: '#FFFFFF', borderRadius: 10, padding: 18 },
  modalTitle: { fontSize: 18, fontWeight: '700', color: '#0F172A' },
  modalSub: { fontSize: 13, color: '#64748B', marginTop: 2, marginBottom: 12 },
  modalArea: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 6,
    padding: 8,
    fontSize: 13,
    height: 70,
    textAlignVertical: 'top',
    marginTop: 6,
    marginBottom: 16,
  },
  modalActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10 },
  modalBack: { paddingVertical: 8, paddingHorizontal: 14 },
  backText: { color: '#64748B', fontWeight: '600' },
  modalConfirm: { backgroundColor: '#EF4444', paddingVertical: 8, paddingHorizontal: 16, borderRadius: 6 },
  confirmText: { color: '#FFFFFF', fontWeight: '700' },
});

export default AdminAppointments;
