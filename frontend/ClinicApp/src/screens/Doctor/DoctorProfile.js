import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, ActivityIndicator } from 'react-native';
import Toast from 'react-native-toast-message';
import useAuth from '../../hooks/useAuth';
import api from '../../api';

const ALL_DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

const DoctorProfile = () => {
  const { user, updateUserInContext } = useAuth();

  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [specialization, setSpecialization] = useState(user?.specialization || '');
  const [qualification, setQualification] = useState(user?.qualification || '');
  const [availableDays, setAvailableDays] = useState(user?.availableDays || []);
  
  // Up to 3 shift slot ranges per day
  const [shiftSlots, setShiftSlots] = useState(
    user?.shiftSlots && user.shiftSlots.length > 0
      ? user.shiftSlots
      : ['09:00 AM - 12:00 PM', '04:00 PM - 06:00 PM']
  );

  const [saving, setSaving] = useState(false);

  const toggleDay = (day) => {
    setAvailableDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  const updateSlot = (index, value) => {
    setShiftSlots((prev) => {
      const copy = [...prev];
      copy[index] = value;
      return copy;
    });
  };

  const addSlot = () => {
    if (shiftSlots.length >= 3) {
      Toast.show({ type: 'info', text1: 'Limit Reached', text2: 'Maximum 3 shift slots allowed per day' });
      return;
    }
    setShiftSlots((prev) => [...prev, '06:00 PM - 09:00 PM']);
  };

  const removeSlot = (index) => {
    setShiftSlots((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      const res = await api.put('/users/me', {
        name: name.trim(),
        phone: phone.trim(),
        specialization: specialization.trim(),
        qualification: qualification.trim(),
        availableDays,
        shiftSlots: shiftSlots.map((s) => s.trim()).filter((s) => s.length > 0),
      });
      await updateUserInContext(res.data);
      Toast.show({ type: 'success', text1: 'Profile Updated' });
    } catch (err) {
      Toast.show({
        type: 'error',
        text1: 'Update Failed',
        text2: err.response?.data?.message || err.message,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Edit Doctor Profile & Shifts</Text>

      <Text style={styles.label}>Full Name</Text>
      <TextInput style={styles.input} value={name} onChangeText={setName} />

      <Text style={styles.label}>Phone Number</Text>
      <TextInput style={styles.input} value={phone} onChangeText={setPhone} keyboardType="phone-pad" />

      <Text style={styles.label}>Specialization</Text>
      <TextInput style={styles.input} value={specialization} onChangeText={setSpecialization} />

      <Text style={styles.label}>Qualification</Text>
      <TextInput style={styles.input} value={qualification} onChangeText={setQualification} />

      <Text style={styles.label}>Available Consulting Days</Text>
      <View style={styles.daysRow}>
        {ALL_DAYS.map((day) => {
          const selected = availableDays.includes(day);
          return (
            <TouchableOpacity
              key={day}
              style={[styles.dayChip, selected && styles.dayChipSelected]}
              onPress={() => toggleDay(day)}
            >
              <Text style={[styles.dayChipText, selected && styles.dayChipTextSelected]}>
                {day.substring(0, 3)}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <View style={styles.slotsHeader}>
        <Text style={styles.label}>Consultation Shift Ranges (Max 3 per day)</Text>
        {shiftSlots.length < 3 && (
          <TouchableOpacity onPress={addSlot}>
            <Text style={styles.addSlotText}>+ Add Shift</Text>
          </TouchableOpacity>
        )}
      </View>

      {shiftSlots.map((slot, idx) => (
        <View key={idx} style={styles.slotRow}>
          <TextInput
            style={[styles.input, styles.slotInput]}
            value={slot}
            onChangeText={(v) => updateSlot(idx, v)}
            placeholder="e.g. 09:00 AM - 12:00 PM"
            placeholderTextColor="#888"
          />
          {shiftSlots.length > 1 && (
            <TouchableOpacity onPress={() => removeSlot(idx)} style={styles.removeSlotBtn}>
              <Text style={styles.removeSlotText}>✕</Text>
            </TouchableOpacity>
          )}
        </View>
      ))}

      <TouchableOpacity
        style={[styles.saveBtn, saving && styles.btnDisabled]}
        onPress={handleSave}
        disabled={saving}
      >
        {saving ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveBtnText}>Save Profile Changes</Text>}
      </TouchableOpacity>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  content: { padding: 16 },
  title: { fontSize: 22, fontWeight: '700', color: '#0F172A', marginBottom: 16 },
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
  daysRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 6, marginBottom: 12 },
  dayChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  dayChipSelected: { backgroundColor: '#2563EB', borderColor: '#2563EB' },
  dayChipText: { fontSize: 13, color: '#334155', fontWeight: '500' },
  dayChipTextSelected: { color: '#FFFFFF', fontWeight: '700' },
  slotsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
  },
  addSlotText: { color: '#2563EB', fontSize: 13, fontWeight: '700' },
  slotRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  slotInput: { flex: 1 },
  removeSlotBtn: { padding: 10 },
  removeSlotText: { color: '#EF4444', fontWeight: '700', fontSize: 16 },
  saveBtn: {
    backgroundColor: '#2563EB',
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 24,
    marginBottom: 30,
  },
  btnDisabled: { opacity: 0.7 },
  saveBtnText: { color: '#FFFFFF', fontSize: 16, fontWeight: '600' },
});

export default DoctorProfile;
