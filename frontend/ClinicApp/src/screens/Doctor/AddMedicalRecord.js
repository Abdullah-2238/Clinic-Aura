import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, ActivityIndicator, Alert } from 'react-native';
import Toast from 'react-native-toast-message';
import api from '../../api';

const AddMedicalRecord = ({ route, navigation }) => {
  const { appointment, patient } = route.params || {};

  const [diagnosis, setDiagnosis] = useState('');
  const [notes, setNotes] = useState('');
  const [prescription, setPrescription] = useState([
    { medicine: '', dosage: '', frequency: '', duration: '' },
  ]);
  const [submitting, setSubmitting] = useState(false);

  const addPrescriptionRow = () => {
    setPrescription((prev) => [
      ...prev,
      { medicine: '', dosage: '', frequency: '', duration: '' },
    ]);
  };

  const updatePrescriptionRow = (index, field, value) => {
    setPrescription((prev) => {
      const copy = [...prev];
      copy[index][field] = value;
      return copy;
    });
  };

  const removePrescriptionRow = (index) => {
    setPrescription((prev) => prev.filter((_, idx) => idx !== index));
  };

  // Rule: Diagnosis AND Advice/Notes are strictly COMPULSORY. Medicine is OPTIONAL.
  const handleSubmit = async () => {
    if (!diagnosis.trim()) {
      Alert.alert('Compulsory Field Missing', 'Diagnosis is required before completing the appointment.');
      return;
    }

    if (!notes.trim()) {
      Alert.alert('Compulsory Field Missing', 'Advice / Clinical Notes is required before completing the appointment.');
      return;
    }

    const validPrescriptions = prescription.filter((p) => p.medicine.trim() !== '');

    try {
      setSubmitting(true);
      await api.post('/medical-records', {
        patient: patient?._id || appointment?.patient?._id,
        appointment: appointment?._id,
        diagnosis: diagnosis.trim(),
        notes: notes.trim(),
        prescription: validPrescriptions,
      });

      Toast.show({
        type: 'success',
        text1: 'Appointment Completed',
        text2: `Token #${appointment?.queueNumber} finalized successfully`,
      });

      navigation.goBack();
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Submission failed';
      Alert.alert('Completion Error', msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Consultation & Finalization</Text>

      <View style={styles.patientBanner}>
        <View style={styles.tokenBox}>
          <Text style={styles.tokenText}>Token #{appointment?.queueNumber}</Text>
        </View>
        <Text style={styles.patientName}>{patient?.name || appointment?.patient?.name}</Text>
        <Text style={styles.patientMeta}>Phone: {patient?.phone || appointment?.patient?.phone || 'N/A'}</Text>
      </View>

      <Text style={styles.requirementNotice}>
        * Diagnosis and Advice/Notes are both compulsory before this appointment can be marked complete.
      </Text>

      <Text style={styles.label}>Diagnosis * (Compulsory)</Text>
      <TextInput
        style={styles.input}
        value={diagnosis}
        onChangeText={setDiagnosis}
        placeholder="E.g. Acute Upper Respiratory Tract Infection"
        placeholderTextColor="#888"
      />

      <Text style={styles.label}>Advice / Clinical Notes * (Compulsory)</Text>
      <TextInput
        style={[styles.input, styles.textArea]}
        value={notes}
        onChangeText={setNotes}
        placeholder="Bed rest for 2 days, steam inhalation, return if fever persists..."
        placeholderTextColor="#888"
        multiline
        numberOfLines={3}
      />

      <View style={styles.rxHeader}>
        <Text style={styles.label}>Medications / Prescription (Optional)</Text>
        <TouchableOpacity onPress={addPrescriptionRow} style={styles.addRxBtn}>
          <Text style={styles.addRxText}>+ Add Medicine</Text>
        </TouchableOpacity>
      </View>

      {prescription.map((rx, idx) => (
        <View key={idx} style={styles.rxCard}>
          <View style={styles.rxTop}>
            <Text style={styles.rxNumber}>Medication #{idx + 1}</Text>
            {prescription.length > 1 && (
              <TouchableOpacity onPress={() => removePrescriptionRow(idx)}>
                <Text style={styles.removeText}>Remove</Text>
              </TouchableOpacity>
            )}
          </View>
          <TextInput
            style={[styles.input, styles.rxInput]}
            value={rx.medicine}
            onChangeText={(v) => updatePrescriptionRow(idx, 'medicine', v)}
            placeholder="Medicine name (e.g. Paracetamol 500mg)"
            placeholderTextColor="#888"
          />
          <View style={styles.rxGrid}>
            <TextInput
              style={[styles.input, styles.rxSmallInput]}
              value={rx.dosage}
              onChangeText={(v) => updatePrescriptionRow(idx, 'dosage', v)}
              placeholder="Dosage (1 tab)"
              placeholderTextColor="#888"
            />
            <TextInput
              style={[styles.input, styles.rxSmallInput]}
              value={rx.frequency}
              onChangeText={(v) => updatePrescriptionRow(idx, 'frequency', v)}
              placeholder="Freq (TDS / BD)"
              placeholderTextColor="#888"
            />
            <TextInput
              style={[styles.input, styles.rxSmallInput]}
              value={rx.duration}
              onChangeText={(v) => updatePrescriptionRow(idx, 'duration', v)}
              placeholder="Duration (3 days)"
              placeholderTextColor="#888"
            />
          </View>
        </View>
      ))}

      <TouchableOpacity
        style={[styles.submitBtn, submitting && styles.btnDisabled]}
        onPress={handleSubmit}
        disabled={submitting}
      >
        {submitting ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.submitBtnText}>Complete & Finalize Consultation</Text>
        )}
      </TouchableOpacity>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  content: { padding: 16 },
  title: { fontSize: 22, fontWeight: '700', color: '#0F172A', marginBottom: 14 },
  patientBanner: {
    backgroundColor: '#EFF6FF',
    padding: 14,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#BFDBFE',
    marginBottom: 12,
  },
  tokenBox: {
    alignSelf: 'flex-start',
    backgroundColor: '#2563EB',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
    marginBottom: 4,
  },
  tokenText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 12,
  },
  patientName: { fontSize: 16, fontWeight: '700', color: '#1E3A8A' },
  patientMeta: { fontSize: 13, color: '#3B82F6', marginTop: 2 },
  requirementNotice: {
    fontSize: 12,
    color: '#D97706',
    backgroundColor: '#FEF3C7',
    padding: 8,
    borderRadius: 6,
    marginBottom: 12,
    fontWeight: '500',
  },
  label: { fontSize: 14, fontWeight: '600', color: '#334155', marginBottom: 6, marginTop: 8 },
  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#0F172A',
  },
  textArea: { height: 80, textAlignVertical: 'top' },
  rxHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 14,
    marginBottom: 8,
  },
  addRxBtn: { paddingVertical: 4, paddingHorizontal: 8 },
  addRxText: { color: '#2563EB', fontWeight: '600', fontSize: 14 },
  rxCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 8,
    padding: 12,
    marginBottom: 10,
  },
  rxTop: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  rxNumber: { fontSize: 12, fontWeight: '700', color: '#64748B' },
  removeText: { fontSize: 12, color: '#EF4444', fontWeight: '600' },
  rxInput: { marginBottom: 8 },
  rxGrid: { flexDirection: 'row', gap: 8 },
  rxSmallInput: { flex: 1, fontSize: 12, paddingVertical: 6 },
  submitBtn: {
    backgroundColor: '#10B981',
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 20,
    marginBottom: 35,
  },
  btnDisabled: { opacity: 0.7 },
  submitBtnText: { color: '#FFFFFF', fontSize: 16, fontWeight: '600' },
});

export default AddMedicalRecord;
