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

const AdminSessions = ({ navigation }) => {
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // Filter: by date (default today)
  const todayStr = new Date().toISOString().split('T')[0];
  const [selectedDate, setSelectedDate] = useState(todayStr);

  // Relocation & Cancellation Modal
  const [cancelModalVisible, setCancelModalVisible] = useState(false);
  const [selectedSession, setSelectedSession] = useState(null);
  const [cancelReason, setCancelReason] = useState('');
  const [relocateDate, setRelocateDate] = useState('');
  const [relocateSlot, setRelocateSlot] = useState('');
  const [cancelling, setCancelling] = useState(false);

  const fetchSessions = useCallback(async (dateFilter, isRefresh = false) => {
    try {
      if (!isRefresh) setLoading(true);
      const res = await api.get('/sessions', {
        params: { date: dateFilter || undefined },
      });
      setSessions(res.data || []);
    } catch (err) {
      console.warn('Admin sessions error', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchSessions(selectedDate);
  }, [selectedDate, fetchSessions]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchSessions(selectedDate, true);
  }, [selectedDate, fetchSessions]);

  const openCancelSessionModal = (session) => {
    setSelectedSession(session);
    setCancelReason('');
    setRelocateDate('');
    setRelocateSlot('');
    setCancelModalVisible(true);
  };

  const handleCancelAndRelocate = async () => {
    if (!cancelReason.trim()) {
      Toast.show({ type: 'error', text1: 'Required', text2: 'Please provide a cancellation reason' });
      return;
    }

    try {
      setCancelling(true);
      const res = await api.post(`/sessions/${selectedSession._id}/cancel`, {
        reason: cancelReason.trim(),
        relocateToDate: relocateDate.trim() || undefined,
        relocateToSlot: relocateSlot.trim() || undefined,
      });

      Toast.show({
        type: 'success',
        text1: 'Session Cancelled',
        text2: res.data.relocatedCount > 0
          ? `${res.data.relocatedCount} appointments relocated`
          : 'Appointments marked cancelled',
      });

      setCancelModalVisible(false);
      fetchSessions(selectedDate);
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

  const renderSessionCard = ({ item }) => {
    const isOngoing = item.status === 'active';
    const isCompleted = item.status === 'completed';
    const isCancelled = item.status === 'cancelled';

    return (
      <View style={[styles.card, isOngoing && styles.cardActive]}>
        <View style={styles.cardHeader}>
          <Text style={styles.docName}>Dr. {item.doctor?.name || 'Physician'}</Text>
          <View
            style={[
              styles.badge,
              isOngoing && { backgroundColor: '#ECFDF5' },
              isCompleted && { backgroundColor: '#EFF6FF' },
              isCancelled && { backgroundColor: '#FEE2E2' },
              item.status === 'not_started' && { backgroundColor: '#F1F5F9' },
            ]}
          >
            <Text
              style={[
                styles.badgeText,
                isOngoing && { color: '#059669' },
                isCompleted && { color: '#2563EB' },
                isCancelled && { color: '#DC2626' },
                item.status === 'not_started' && { color: '#475569' },
              ]}
            >
              {item.status.toUpperCase()}
            </Text>
          </View>
        </View>

        <Text style={styles.specialization}>{item.doctor?.specialization || 'General Practice'}</Text>
        <Text style={styles.shiftTime}>⏰ {item.timeSlot} | 📅 {item.date.split('T')[0]}</Text>

        {item.currentAppointment && (
          <View style={styles.activePatientBox}>
            <Text style={styles.activePatientText}>
              🩺 Current Patient: {item.currentAppointment.patient?.name || 'In Consultation'} (Token #{item.currentAppointment.queueNumber || '1'})
            </Text>
          </View>
        )}

        <View style={styles.actionsRow}>
          <TouchableOpacity
            style={styles.inspectBtn}
            onPress={() =>
              navigation.navigate('AdminSessionDetails', { sessionId: item._id, session: item })
            }
          >
            <Text style={styles.inspectBtnText}>View Appointments List →</Text>
          </TouchableOpacity>

          {!isCompleted && !isCancelled && (
            <TouchableOpacity
              style={styles.cancelSessionBtn}
              onPress={() => openCancelSessionModal(item)}
            >
              <Text style={styles.cancelSessionBtnText}>Cancel / Relocate</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <HeaderBar title="Admin - Clinical Sessions" />

      {/* Date filter bar */}
      <View style={styles.dateBar}>
        <Text style={styles.dateBarLabel}>Date Filter (YYYY-MM-DD):</Text>
        <TextInput
          style={styles.dateInput}
          value={selectedDate}
          onChangeText={setSelectedDate}
          placeholder="YYYY-MM-DD"
        />
      </View>

      <FlatList
        data={sessions}
        keyExtractor={(item) => item._id}
        renderItem={renderSessionCard}
        refreshing={refreshing}
        onRefresh={onRefresh}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          !loading && (
            <View style={styles.empty}>
              <Text style={styles.emptyText}>No clinical sessions scheduled for {selectedDate}</Text>
            </View>
          )
        }
      />

      {/* Cancel and Relocate Modal */}
      <Modal visible={cancelModalVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <ScrollView contentContainerStyle={styles.modalBox}>
            <Text style={styles.modalTitle}>Cancel & Relocate Session</Text>
            <Text style={styles.modalSub}>
              Doctor: Dr. {selectedSession?.doctor?.name} | {selectedSession?.timeSlot}
            </Text>

            <Text style={styles.fieldLabel}>Cancellation Reason *</Text>
            <TextInput
              style={styles.inputArea}
              value={cancelReason}
              onChangeText={setCancelReason}
              placeholder="E.g. Doctor emergency leave..."
              multiline
            />

            <Text style={styles.fieldLabel}>Relocate to New Date (Optional, YYYY-MM-DD)</Text>
            <TextInput
              style={styles.singleInput}
              value={relocateDate}
              onChangeText={setRelocateDate}
              placeholder="YYYY-MM-DD"
            />

            <Text style={styles.fieldLabel}>Relocate to New Shift Slot (Optional)</Text>
            <TextInput
              style={styles.singleInput}
              value={relocateSlot}
              onChangeText={setRelocateSlot}
              placeholder="e.g. 04:00 PM - 06:00 PM"
            />

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCloseBtn}
                onPress={() => setCancelModalVisible(false)}
              >
                <Text style={styles.closeBtnText}>Back</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.modalSubmitBtn, cancelling && { opacity: 0.7 }]}
                disabled={cancelling}
                onPress={handleCancelAndRelocate}
              >
                {cancelling ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.submitBtnText}>Cancel & Process</Text>
                )}
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  dateBar: {
    backgroundColor: '#FFFFFF',
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  dateBarLabel: { fontSize: 13, fontWeight: '600', color: '#334155' },
  dateInput: {
    flex: 1,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    fontSize: 13,
  },
  list: { padding: 14 },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  cardActive: {
    borderColor: '#10B981',
    borderWidth: 2,
    backgroundColor: '#F0FDF4',
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  docName: { fontSize: 16, fontWeight: '700', color: '#0F172A' },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 4 },
  badgeText: { fontSize: 11, fontWeight: '700' },
  specialization: { fontSize: 13, color: '#2563EB', marginTop: 2 },
  shiftTime: { fontSize: 12, color: '#64748B', marginTop: 4 },
  activePatientBox: {
    backgroundColor: '#FEF3C7',
    padding: 8,
    borderRadius: 6,
    marginTop: 8,
  },
  activePatientText: { fontSize: 12, color: '#92400E', fontWeight: '600' },
  actionsRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 12 },
  inspectBtn: { paddingVertical: 6 },
  inspectBtnText: { color: '#2563EB', fontWeight: '600', fontSize: 13 },
  cancelSessionBtn: {
    backgroundColor: '#FEE2E2',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 6,
  },
  cancelSessionBtnText: { color: '#DC2626', fontWeight: '600', fontSize: 12 },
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
  modalSub: { fontSize: 13, color: '#64748B', marginTop: 2, marginBottom: 14 },
  fieldLabel: { fontSize: 13, fontWeight: '600', color: '#334155', marginTop: 8, marginBottom: 4 },
  inputArea: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 6,
    padding: 8,
    fontSize: 13,
    height: 60,
    textAlignVertical: 'top',
  },
  singleInput: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    fontSize: 13,
  },
  modalActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 18 },
  modalCloseBtn: { paddingVertical: 8, paddingHorizontal: 14 },
  closeBtnText: { color: '#64748B', fontWeight: '600' },
  modalSubmitBtn: { backgroundColor: '#EF4444', paddingVertical: 8, paddingHorizontal: 16, borderRadius: 6 },
  submitBtnText: { color: '#FFFFFF', fontWeight: '700' },
});

export default AdminSessions;
