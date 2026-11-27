import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, FlatList, StyleSheet, ActivityIndicator } from 'react-native';
import api from '../../api';

const AdminSessionDetails = ({ route }) => {
  const { sessionId } = route.params || {};
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);

  const fetchSessionDetails = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.get(`/sessions/${sessionId}/details`);
      setData(res.data);
    } catch (err) {
      console.warn('Session details error', err);
    } finally {
      setLoading(false);
    }
  }, [sessionId]);

  useEffect(() => {
    fetchSessionDetails();
  }, [fetchSessionDetails]);

  const renderAppointment = ({ item }) => {
    const isOngoing = item.status === 'in_progress';
    const isCompleted = item.status === 'completed';
    const isCancelled = item.status === 'cancelled';

    return (
      <View style={[styles.appCard, isOngoing && styles.appCardOngoing]}>
        <View style={styles.appTop}>
          <Text style={styles.tokenText}>Token #{item.queueNumber}</Text>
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
        <Text style={styles.phone}>Phone: {item.patient?.phone || 'N/A'}</Text>
        {item.reason ? <Text style={styles.reason}>Reason: {item.reason}</Text> : null}
      </View>
    );
  };

  if (loading && !data) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color="#2563EB" size="large" />
      </View>
    );
  }

  const { session, appointments = [] } = data || {};

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.doctorName}>Dr. {session?.doctor?.name}</Text>
        <Text style={styles.meta}>Shift: {session?.timeSlot} | {session?.date?.split('T')[0]}</Text>
        <Text style={styles.meta}>Total Queue: {appointments.length} Patients</Text>
      </View>

      <FlatList
        data={appointments}
        keyExtractor={(item) => item._id}
        renderItem={renderAppointment}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyText}>No appointments booked in this session</Text>
          </View>
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  doctorName: { fontSize: 18, fontWeight: '700', color: '#0F172A' },
  meta: { fontSize: 13, color: '#64748B', marginTop: 3 },
  list: { padding: 14 },
  appCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  appCardOngoing: {
    borderColor: '#F59E0B',
    borderWidth: 2,
    backgroundColor: '#FFFBEB',
  },
  appTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  tokenText: { fontSize: 13, fontWeight: '700', color: '#1E40AF' },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 4 },
  badgeText: { fontSize: 11, fontWeight: '700' },
  patientName: { fontSize: 15, fontWeight: '700', color: '#0F172A', marginTop: 4 },
  phone: { fontSize: 12, color: '#64748B', marginTop: 1 },
  reason: { fontSize: 12, color: '#475569', marginTop: 4, fontStyle: 'italic' },
  empty: { paddingVertical: 40, alignItems: 'center' },
  emptyText: { color: '#64748B', fontSize: 14 },
});

export default AdminSessionDetails;
