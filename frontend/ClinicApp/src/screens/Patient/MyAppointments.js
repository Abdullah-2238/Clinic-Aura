import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, ActivityIndicator, Alert, Modal, TextInput } from 'react-native';
import Toast from 'react-native-toast-message';
import api from '../../api';
import { HeaderBar } from '../../components/HeaderBar';

const AppointmentCard = React.memo(({ item, onCancel }) => {
  const isCancellable = item.status === 'confirmed';

  const statusColor = {
    confirmed: '#10B981',
    in_progress: '#F59E0B',
    completed: '#3B82F6',
    cancelled: '#EF4444',
  }[item.status] || '#6B7280';

  return (
    <View style={styles.card}>
      <View style={styles.topRow}>
        <View style={styles.tokenBadge}>
          <Text style={styles.tokenText}>Token #{item.queueNumber}</Text>
        </View>
        <View style={[styles.badge, { backgroundColor: statusColor + '20' }]}>
          <Text style={[styles.badgeText, { color: statusColor }]}>
            {item.status === 'in_progress' ? 'IN CONSULTATION' : item.status.toUpperCase()}
          </Text>
        </View>
      </View>

      <Text style={styles.doctorName}>{item.doctor?.name || 'Dr. Specialist'}</Text>
      <Text style={styles.specialty}>{item.doctor?.specialization || 'Consultant'}</Text>

      <View style={styles.detailsRow}>
        <Text style={styles.detailText}>
          📅 {new Date(item.date).toISOString().split('T')[0]}
        </Text>
        <Text style={styles.detailText}>⏰ {item.timeSlot}</Text>
      </View>

      {item.reason ? (
        <Text style={styles.reasonText}>Reason: {item.reason}</Text>
      ) : null}

      {item.cancellationReason ? (
        <Text style={styles.cancelReasonText}>
          Cancellation Note: {item.cancellationReason}
        </Text>
      ) : null}

      {isCancellable && (
        <TouchableOpacity
          style={styles.cancelBtn}
          onPress={() => onCancel(item)}
        >
          <Text style={styles.cancelBtnText}>Cancel Appointment</Text>
        </TouchableOpacity>
      )}
    </View>
  );
});

const MyAppointments = () => {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);

  const fetchAppointments = useCallback(async (pageNum = 1, isRefresh = false) => {
    try {
      if (pageNum === 1 && !isRefresh) setLoading(true);
      const res = await api.get('/appointments/my', {
        params: { page: pageNum, limit: 10 },
      });
      setAppointments((prev) => (pageNum === 1 ? res.data.data : [...prev, ...res.data.data]));
      setTotal(res.data.total);
      setPage(pageNum);
    } catch (err) {
      console.warn('Fetch appointments error:', err.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchAppointments(1);
  }, [fetchAppointments]);

  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    fetchAppointments(1, true);
  }, [fetchAppointments]);

  const handleLoadMore = useCallback(() => {
    if (!loading && appointments.length < total) {
      fetchAppointments(page + 1);
    }
  }, [loading, appointments.length, total, page, fetchAppointments]);

  const handleCancel = useCallback((appointment) => {
    Alert.alert(
      'Cancel Appointment',
      `Are you sure you want to cancel Token #${appointment.queueNumber} with ${appointment.doctor?.name}?`,
      [
        { text: 'Keep It', style: 'cancel' },
        {
          text: 'Yes, Cancel',
          style: 'destructive',
          onPress: async () => {
            const previousList = [...appointments];
            setAppointments((prev) =>
              prev.map((app) =>
                app._id === appointment._id
                  ? { ...app, status: 'cancelled', cancellationReason: 'Cancelled by patient' }
                  : app
              )
            );

            try {
              await api.patch(`/appointments/${appointment._id}/cancel`, {
                reason: 'Cancelled by patient',
              });
              Toast.show({ type: 'success', text1: 'Appointment Cancelled' });
            } catch (err) {
              setAppointments(previousList);
              Toast.show({
                type: 'error',
                text1: 'Cancellation Failed',
                text2: err.response?.data?.message || err.message,
              });
            }
          },
        },
      ]
    );
  }, [appointments]);

  const renderItem = useCallback(
    ({ item }) => <AppointmentCard item={item} onCancel={handleCancel} />,
    [handleCancel]
  );

  const keyExtractor = useCallback((item) => item._id, []);

  return (
    <View style={styles.container}>
      <HeaderBar title="My Booked Appointments" />
      <FlatList
        data={appointments}
        keyExtractor={keyExtractor}
        renderItem={renderItem}
        onRefresh={handleRefresh}
        refreshing={refreshing}
        onEndReached={handleLoadMore}
        onEndReachedThreshold={0.5}
        initialNumToRender={8}
        maxToRenderPerBatch={8}
        windowSize={5}
        removeClippedSubviews={true}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          !loading && (
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>No appointments booked yet</Text>
            </View>
          )
        }
        ListFooterComponent={
          loading && page > 1 ? <ActivityIndicator style={styles.footerLoader} color="#2563EB" /> : null
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F1F5F9',
  },
  listContent: {
    padding: 12,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  tokenBadge: {
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  tokenText: {
    color: '#1E40AF',
    fontSize: 12,
    fontWeight: '700',
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  doctorName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
  },
  specialty: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 1,
  },
  detailsRow: {
    flexDirection: 'row',
    gap: 16,
    marginTop: 8,
  },
  detailText: {
    fontSize: 13,
    color: '#334155',
  },
  reasonText: {
    fontSize: 13,
    color: '#475569',
    marginTop: 6,
    fontStyle: 'italic',
  },
  cancelReasonText: {
    fontSize: 12,
    color: '#EF4444',
    marginTop: 4,
  },
  cancelBtn: {
    marginTop: 10,
    paddingVertical: 8,
    alignItems: 'center',
    backgroundColor: '#FEE2E2',
    borderRadius: 6,
  },
  cancelBtnText: {
    color: '#EF4444',
    fontSize: 13,
    fontWeight: '600',
  },
  emptyContainer: {
    paddingVertical: 40,
    alignItems: 'center',
  },
  emptyText: {
    color: '#64748B',
    fontSize: 15,
  },
  footerLoader: {
    marginVertical: 12,
  },
});

export default MyAppointments;
