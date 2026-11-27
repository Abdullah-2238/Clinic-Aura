import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, RefreshControl } from 'react-native';
import api from '../../api';
import useAuth from '../../hooks/useAuth';
import { HeaderBar } from '../../components/HeaderBar';

const DoctorDashboard = ({ navigation }) => {
  const { user } = useAuth();
  const [stats, setStats] = useState({ today: 0, pending: 0, total: 0 });
  const [refreshing, setRefreshing] = useState(false);

  const fetchStats = useCallback(async () => {
    try {
      const res = await api.get('/appointments/my', { params: { limit: 50 } });
      const apps = res.data.data || [];
      const todayStr = new Date().toISOString().split('T')[0];
      const todayCount = apps.filter((a) => a.date && a.date.startsWith(todayStr)).length;
      const pendingCount = apps.filter((a) => a.status === 'pending').length;

      setStats({
        today: todayCount,
        pending: pendingCount,
        total: res.data.total || apps.length,
      });
    } catch (err) {
      console.warn('Doctor stats fetch error', err);
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchStats();
  }, [fetchStats]);

  return (
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      <HeaderBar title="Doctor Dashboard" />

      <View style={styles.content}>
        <View style={styles.welcomeBanner}>
          <Text style={styles.welcomeTitle}>Welcome back, {user?.name}</Text>
          <Text style={styles.welcomeSub}>{user?.specialization || 'Doctor'} • {user?.qualification || 'MBBS'}</Text>
        </View>

        <Text style={styles.sectionHeader}>Overview</Text>
        <View style={styles.statsRow}>
          <View style={[styles.statCard, { borderLeftColor: '#3B82F6' }]}>
            <Text style={styles.statNumber}>{stats.today}</Text>
            <Text style={styles.statLabel}>Today's Appointments</Text>
          </View>
          <View style={[styles.statCard, { borderLeftColor: '#F59E0B' }]}>
            <Text style={styles.statNumber}>{stats.pending}</Text>
            <Text style={styles.statLabel}>Pending Confirmation</Text>
          </View>
          <View style={[styles.statCard, { borderLeftColor: '#10B981' }]}>
            <Text style={styles.statNumber}>{stats.total}</Text>
            <Text style={styles.statLabel}>Total Assigned</Text>
          </View>
        </View>

        <Text style={styles.sectionHeader}>Quick Actions</Text>
        <TouchableOpacity
          style={styles.actionBtn}
          onPress={() => navigation.navigate('DoctorAppointments')}
        >
          <Text style={styles.actionBtnTitle}>📅 Manage Appointments</Text>
          <Text style={styles.actionBtnSub}>View, confirm, complete, or cancel consultations</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionBtn}
          onPress={() => navigation.navigate('StartSession')}
        >
          <Text style={styles.actionBtnTitle}>🩺 Start Patient Session</Text>
          <Text style={styles.actionBtnSub}>Record medical notes and write prescriptions</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionBtn}
          onPress={() => navigation.navigate('DoctorProfile')}
        >
          <Text style={styles.actionBtnTitle}>⚙️ Profile & Availability</Text>
          <Text style={styles.actionBtnSub}>Update available days, phone number, and specialty</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  content: {
    padding: 16,
  },
  welcomeBanner: {
    backgroundColor: '#1E3A8A',
    borderRadius: 10,
    padding: 18,
    marginBottom: 20,
  },
  welcomeTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  welcomeSub: {
    fontSize: 14,
    color: '#93C5FD',
    marginTop: 4,
  },
  sectionHeader: {
    fontSize: 16,
    fontWeight: '700',
    color: '#334155',
    marginBottom: 10,
    marginTop: 4,
  },
  statsRow: {
    gap: 10,
    marginBottom: 20,
  },
  statCard: {
    backgroundColor: '#FFFFFF',
    padding: 14,
    borderRadius: 8,
    borderLeftWidth: 4,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  statNumber: {
    fontSize: 22,
    fontWeight: '700',
    color: '#0F172A',
  },
  statLabel: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 2,
  },
  actionBtn: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 8,
    padding: 14,
    marginBottom: 10,
  },
  actionBtnTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1E293B',
  },
  actionBtnSub: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 3,
  },
});

export default DoctorDashboard;
