import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';

const PrescriptionScreen = ({ route }) => {
  const { prescription = [], patientName, doctorName } = route.params || {};

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Prescription Summary</Text>
      <View style={styles.headerBox}>
        <Text style={styles.headerText}>Doctor: {doctorName || 'Attending Physician'}</Text>
        <Text style={styles.headerText}>Patient: {patientName || 'Patient'}</Text>
        <Text style={styles.headerDate}>Issued: {new Date().toLocaleDateString()}</Text>
      </View>

      <Text style={styles.sectionTitle}>Medications Prescribed</Text>
      {prescription.map((rx, idx) => (
        <View key={idx} style={styles.rxCard}>
          <Text style={styles.rxName}>{idx + 1}. {rx.medicine}</Text>
          <Text style={styles.rxDetail}>Dosage: {rx.dosage || '-'}</Text>
          <Text style={styles.rxDetail}>Frequency: {rx.frequency || '-'}</Text>
          <Text style={styles.rxDetail}>Duration: {rx.duration || '-'}</Text>
        </View>
      ))}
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
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 16,
  },
  headerBox: {
    backgroundColor: '#EFF6FF',
    borderRadius: 8,
    padding: 14,
    borderWidth: 1,
    borderColor: '#BFDBFE',
    marginBottom: 18,
  },
  headerText: {
    fontSize: 14,
    color: '#1E3A8A',
    fontWeight: '600',
    marginBottom: 3,
  },
  headerDate: {
    fontSize: 12,
    color: '#3B82F6',
    marginTop: 4,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#334155',
    marginBottom: 10,
  },
  rxCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 8,
    padding: 14,
    marginBottom: 10,
  },
  rxName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 6,
  },
  rxDetail: {
    fontSize: 13,
    color: '#64748B',
    marginBottom: 2,
  },
});

export default PrescriptionScreen;
