import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, ActivityIndicator, ScrollView } from 'react-native';
import api from '../../api';
import { HeaderBar } from '../../components/HeaderBar';

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const AppointmentHistory = () => {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth()); // 0-indexed
  const [selectedDate, setSelectedDate] = useState('ALL');

  const fetchPastAppointments = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.get('/appointments/my', {
        params: { limit: 100 },
      });
      setAppointments(res.data.data || []);
    } catch (err) {
      console.warn('History fetch error', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPastAppointments();
  }, [fetchPastAppointments]);

  // Filter 1: By Month
  const monthFiltered = useMemo(() => {
    return appointments.filter((app) => {
      const d = new Date(app.date);
      return d.getMonth() === selectedMonth;
    });
  }, [appointments, selectedMonth]);

  // Extract unique relevant dates within selected month
  const relevantDates = useMemo(() => {
    const dates = monthFiltered.map((a) => a.date.split('T')[0]);
    return ['ALL', ...new Set(dates)].sort();
  }, [monthFiltered]);

  // Filter 2: By Date (or ALL)
  const finalFiltered = useMemo(() => {
    if (selectedDate === 'ALL') return monthFiltered;
    return monthFiltered.filter((a) => a.date.startsWith(selectedDate));
  }, [monthFiltered, selectedDate]);

  const renderItem = ({ item }) => {
    const statusColor = {
      completed: '#2563EB',
      cancelled: '#EF4444',
      confirmed: '#10B981',
      in_progress: '#F59E0B',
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
        <Text style={styles.meta}>
          📅 {item.date.split('T')[0]} | ⏰ {item.timeSlot}
        </Text>
        {item.reason ? <Text style={styles.reason}>Reason: {item.reason}</Text> : null}
        {item.cancellationReason ? (
          <Text style={styles.cancelNote}>Cancelled: {item.cancellationReason}</Text>
        ) : null}
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <HeaderBar title="Appointment History" />

      {/* Filter 1: Month selector */}
      <View style={styles.filterBar}>
        <Text style={styles.filterTitle}>Filter by Month:</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
          {MONTH_NAMES.map((m, idx) => {
            const isSelected = selectedMonth === idx;
            return (
              <TouchableOpacity
                key={m}
                style={[styles.chip, isSelected && styles.chipActive]}
                onPress={() => {
                  setSelectedMonth(idx);
                  setSelectedDate('ALL');
                }}
              >
                <Text style={[styles.chipText, isSelected && styles.chipTextActive]}>{m.substring(0, 3)}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Filter 2: Relevant Dates within selected month */}
      <View style={styles.filterBar}>
        <Text style={styles.filterTitle}>Relevant Dates:</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
          {relevantDates.map((dStr) => {
            const isSelected = selectedDate === dStr;
            return (
              <TouchableOpacity
                key={dStr}
                style={[styles.chip, isSelected && styles.chipActive]}
                onPress={() => setSelectedDate(dStr)}
              >
                <Text style={[styles.chipText, isSelected && styles.chipTextActive]}>
                  {dStr === 'ALL' ? 'All Dates' : dStr}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      <FlatList
        data={finalFiltered}
        keyExtractor={(item) => item._id}
        renderItem={renderItem}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          !loading && (
            <View style={styles.empty}>
              <Text style={styles.emptyText}>No past appointments found for this filter</Text>
            </View>
          )
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  filterBar: {
    backgroundColor: '#FFFFFF',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  filterTitle: { fontSize: 12, fontWeight: '700', color: '#475569', marginBottom: 4 },
  chipRow: { flexDirection: 'row', gap: 6 },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  chipActive: { backgroundColor: '#2563EB', borderColor: '#2563EB' },
  chipText: { fontSize: 12, color: '#334155', fontWeight: '600' },
  chipTextActive: { color: '#FFFFFF' },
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
  token: { fontSize: 13, fontWeight: '700', color: '#2563EB' },
  badge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 4 },
  badgeText: { fontSize: 11, fontWeight: '700' },
  patient: { fontSize: 15, fontWeight: '700', color: '#0F172A', marginTop: 4 },
  meta: { fontSize: 12, color: '#64748B', marginTop: 2 },
  reason: { fontSize: 12, color: '#475569', marginTop: 4, fontStyle: 'italic' },
  cancelNote: { fontSize: 12, color: '#EF4444', marginTop: 4 },
  empty: { paddingVertical: 40, alignItems: 'center' },
  emptyText: { color: '#64748B', fontSize: 14 },
});

export default AppointmentHistory;
