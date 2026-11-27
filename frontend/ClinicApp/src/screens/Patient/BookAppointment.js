import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ActivityIndicator, ScrollView } from 'react-native';
import Toast from 'react-native-toast-message';
import api from '../../api';
import MonthCalendar from '../../components/MonthCalendar';

const DEFAULT_SHIFT_SLOTS = ['09:00 AM - 12:00 PM', '04:00 PM - 06:00 PM'];

const BookAppointment = ({ route, navigation }) => {
  const { doctor } = route.params || {};
  const [selectedDate, setSelectedDate] = useState('');
  const shiftSlots = (doctor?.shiftSlots && doctor.shiftSlots.length > 0)
    ? doctor.shiftSlots
    : DEFAULT_SHIFT_SLOTS;

  const [selectedSlot, setSelectedSlot] = useState(shiftSlots[0]);
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleBooking = async () => {
    if (!doctor?._id) {
      Toast.show({ type: 'error', text1: 'Error', text2: 'No doctor selected' });
      return;
    }
    if (!selectedDate) {
      Toast.show({ type: 'error', text1: 'Error', text2: 'Please pick an available date from the calendar' });
      return;
    }
    if (!selectedSlot) {
      Toast.show({ type: 'error', text1: 'Error', text2: 'Please select a shift time range' });
      return;
    }

    try {
      setSubmitting(true);
      const res = await api.post('/appointments', {
        doctor: doctor._id,
        date: selectedDate,
        timeSlot: selectedSlot,
        reason: reason.trim(),
      });

      Toast.show({
        type: 'success',
        text1: 'Appointment Booked!',
        text2: `You are Token #${res.data.queueNumber} in the queue`,
      });

      // Navigate to patient's appointments tab cleanly (fixing navigation error)
      navigation.navigate('PatientTabs', { screen: 'MyAppointmentsTab' });
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Booking failed';
      Toast.show({ type: 'error', text1: 'Booking Failed', text2: msg });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Book Appointment</Text>

      <View style={styles.doctorCard}>
        <Text style={styles.doctorName}>{doctor?.name || 'Doctor'}</Text>
        <Text style={styles.doctorSpec}>{doctor?.specialization || 'General Physician'}</Text>
        <Text style={styles.doctorDays}>
          Available: {doctor?.availableDays ? doctor.availableDays.join(', ') : 'All days'}
        </Text>
      </View>

      <Text style={styles.label}>Select Date</Text>
      <MonthCalendar
        availableDays={doctor?.availableDays || []}
        disabledDates={doctor?.disabledDates || []}
        selectedDate={selectedDate}
        onSelectDate={setSelectedDate}
      />

      {selectedDate ? (
        <View style={styles.chosenDateBox}>
          <Text style={styles.chosenDateText}>Selected: {selectedDate}</Text>
        </View>
      ) : null}

      <Text style={styles.label}>Select Shift Slot</Text>
      <View style={styles.slotGrid}>
        {shiftSlots.map((slot) => {
          const isSelected = selectedSlot === slot;
          return (
            <TouchableOpacity
              key={slot}
              style={[styles.slotItem, isSelected && styles.slotItemSelected]}
              onPress={() => setSelectedSlot(slot)}
            >
              <Text style={[styles.slotText, isSelected && styles.slotTextSelected]}>
                {slot}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <Text style={styles.label}>Reason for Visit (optional)</Text>
      <TextInput
        style={[styles.input, styles.textArea]}
        value={reason}
        onChangeText={setReason}
        placeholder="Brief description of symptoms or consultation..."
        placeholderTextColor="#888"
        multiline
        numberOfLines={3}
      />

      <TouchableOpacity
        style={[styles.confirmBtn, submitting && styles.btnDisabled]}
        onPress={handleBooking}
        disabled={submitting}
      >
        {submitting ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Text style={styles.confirmBtnText}>Confirm Booking & Get Token</Text>
        )}
      </TouchableOpacity>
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
  doctorCard: {
    backgroundColor: '#EFF6FF',
    padding: 14,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#BFDBFE',
    marginBottom: 16,
  },
  doctorName: {
    fontSize: 17,
    fontWeight: '700',
    color: '#1E3A8A',
  },
  doctorSpec: {
    fontSize: 14,
    color: '#2563EB',
    marginTop: 2,
  },
  doctorDays: {
    fontSize: 12,
    color: '#10B981',
    marginTop: 4,
    fontWeight: '500',
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#334155',
    marginBottom: 8,
  },
  chosenDateBox: {
    backgroundColor: '#F1F5F9',
    padding: 8,
    borderRadius: 6,
    marginBottom: 12,
    alignItems: 'center',
  },
  chosenDateText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#2563EB',
  },
  slotGrid: {
    gap: 8,
    marginBottom: 14,
  },
  slotItem: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  slotItemSelected: {
    backgroundColor: '#2563EB',
    borderColor: '#2563EB',
  },
  slotText: {
    fontSize: 14,
    color: '#334155',
    fontWeight: '600',
  },
  slotTextSelected: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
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
  textArea: {
    height: 80,
    textAlignVertical: 'top',
  },
  confirmBtn: {
    backgroundColor: '#2563EB',
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 20,
    marginBottom: 30,
  },
  btnDisabled: {
    opacity: 0.7,
  },
  confirmBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default BookAppointment;
