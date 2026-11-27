import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, RefreshControl } from 'react-native';
import api from '../../api';
import useAuth from '../../hooks/useAuth';
import { HeaderBar } from '../../components/HeaderBar';

const AdminDashboard = ({ navigation }) => {
  const { user } = useAuth();
  const [stats, setStats] = useState({ doctors: 0, appointments: 0 });
  const [refreshing, setRefreshing] = useState(false);

  // Parallel requests per Section 9.4
  const fetchOverview = useCallback(async () => {
    try {
      const [docRes, appRes] = await Promise.all([
        api.get('/users/doctors', { params: { limit: 1 } }),
        api.get('/appointments', { params: { limit: 1 } }),
      ]);
      setStats({
        doctors: docRes.data.total || 0,
        appointments: appRes.data.total || 0,
      });
    } catch (err) {
      console.warn('Admin stats fetch error', err);
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchOverview();
  }, [fetchOverview]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchOverview();
  }, [fetchOverview]);

  return (
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      <HeaderBar title="Admin Console" />
      <View style={styles.content}>
        <View style={styles.banner}>
          <Text style={styles.bannerTitle}>Clinic Administration</Text>
          <Text style={styles.bannerSub}>Logged in as: {user?.name}</Text>
        </View>

        <Text style={styles.sectionHeader}>System Overview</Text>
        <View style={styles.statsRow}>
          <View style={[styles.statCard, { borderLeftColor: '#3B82F6' }]}>
            <Text style={styles.statNumber}>{stats.doctors}</Text>
            <Text style={styles.statLabel}>Registered Doctors</Text>
          </View>
          <View style={[styles.statCard, { borderLeftColor: '#10B981' }]}>
            <Text style={styles.statNumber}>{stats.appointments}</Text>
            <Text style={styles.statLabel}>Total System Appointments</Text>
          </View>
        </View>

        <Text style={styles.sectionHeader}>Admin Controls</Text>
        <TouchableOpacity
          style={styles.actionBtn}
          onPress={() => navigation.navigate('ManageDoctors')}
        >
          <Text style={styles.actionBtnTitle}>👨‍⚕️ Manage Doctors</Text>
          <Text style={styles.actionBtnSub}>Add new doctors, edit credentials, or remove accounts</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionBtn}
          onPress={() => navigation.navigate('AdminAppointments')}
        >
          <Text style={styles.actionBtnTitle}>📊 All Clinic Appointments</Text>
          <Text style={styles.actionBtnSub}>View and audit appointments across all doctors and patients</Text>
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
  banner: {
    backgroundColor: '#0F172A',
    borderRadius: 10,
    padding: 18,
    marginBottom: 20,
  },
  bannerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  bannerSub: {
    fontSize: 14,
    color: '#94A3B8',
    marginTop: 4,
  },
  sectionHeader: {
    fontSize: 16,
    fontWeight: '700',
    color: '#334155',
    marginBottom: 10,
  },
  statsRow: {
    gap: 10,
    marginBottom: 20,
  },
  statCard: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 8,
    borderLeftWidth: 4,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  statNumber: {
    fontSize: 24,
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
    padding: 16,
    marginBottom: 12,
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

export default AdminDashboard;
