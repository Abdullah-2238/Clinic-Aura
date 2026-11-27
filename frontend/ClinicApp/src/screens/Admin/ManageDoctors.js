import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Modal,
  ActivityIndicator,
  Alert,
  ScrollView,
} from 'react-native';
import Toast from 'react-native-toast-message';
import api from '../../api';
import { HeaderBar } from '../../components/HeaderBar';

const ALL_DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

const ManageDoctors = () => {
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // Modal form states
  const [modalVisible, setModalVisible] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [selectedDoctorId, setSelectedDoctorId] = useState(null);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [phone, setPhone] = useState('');
  const [specialization, setSpecialization] = useState('');
  const [qualification, setQualification] = useState('');
  const [availableDays, setAvailableDays] = useState([]);
  const [shiftSlots, setShiftSlots] = useState(['09:00 AM - 12:00 PM', '04:00 PM - 06:00 PM']);
  const [submitting, setSubmitting] = useState(false);

  // Blackout Date Modal State
  const [blackoutModalVisible, setBlackoutModalVisible] = useState(false);
  const [doctorForBlackout, setDoctorForBlackout] = useState(null);
  const [blackoutDateInput, setBlackoutDateInput] = useState('');
  const [togglingDate, setTogglingDate] = useState(false);

  const fetchDoctors = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.get('/users/doctors', { params: { limit: 50 } });
      setDoctors(res.data.data || []);
    } catch (err) {
      console.warn('Manage doctors error', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchDoctors();
  }, [fetchDoctors]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchDoctors();
  }, [fetchDoctors]);

  const openCreateModal = () => {
    setIsEditing(false);
    setSelectedDoctorId(null);
    setName('');
    setEmail('');
    setPassword('');
    setShowPassword(false);
    setPhone('');
    setSpecialization('');
    setQualification('');
    setAvailableDays(['Monday', 'Wednesday', 'Friday']);
    setShiftSlots(['09:00 AM - 12:00 PM', '04:00 PM - 06:00 PM']);
    setModalVisible(true);
  };

  const openEditModal = (doc) => {
    setIsEditing(true);
    setSelectedDoctorId(doc._id);
    setName(doc.name || '');
    setEmail(doc.email || '');
    setPhone(doc.phone || '');
    setSpecialization(doc.specialization || '');
    setQualification(doc.qualification || '');
    setAvailableDays(doc.availableDays || []);
    setShiftSlots(doc.shiftSlots || ['09:00 AM - 12:00 PM']);
    setModalVisible(true);
  };

  const toggleDay = (day) => {
    setAvailableDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  const handleSave = async () => {
    if (!name.trim() || (!isEditing && (!email.trim() || !password))) {
      Toast.show({ type: 'error', text1: 'Validation Error', text2: 'Please fill in required fields' });
      return;
    }

    try {
      setSubmitting(true);
      if (isEditing) {
        await api.put(`/users/doctors/${selectedDoctorId}`, {
          name: name.trim(),
          phone: phone.trim(),
          specialization: specialization.trim(),
          qualification: qualification.trim(),
          availableDays,
          shiftSlots,
        });
        Toast.show({ type: 'success', text1: 'Doctor Updated' });
      } else {
        await api.post('/users/doctors', {
          name: name.trim(),
          email: email.trim().toLowerCase(),
          password,
          phone: phone.trim(),
          specialization: specialization.trim(),
          qualification: qualification.trim(),
          availableDays,
          shiftSlots,
        });
        Toast.show({ type: 'success', text1: 'Doctor Created Successfully' });
      }
      setModalVisible(false);
      fetchDoctors();
    } catch (err) {
      Toast.show({
        type: 'error',
        text1: 'Save Failed',
        text2: err.response?.data?.message || err.message,
      });
    } finally {
      setSubmitting(false);
    }
  };

  const openBlackoutModal = (doc) => {
    setDoctorForBlackout(doc);
    setBlackoutDateInput(new Date().toISOString().split('T')[0]);
    setBlackoutModalVisible(true);
  };

  const handleToggleBlackoutDate = async () => {
    if (!blackoutDateInput.trim()) {
      Toast.show({ type: 'error', text1: 'Required', text2: 'Please enter a valid date' });
      return;
    }

    try {
      setTogglingDate(true);
      const res = await api.post(`/users/doctors/${doctorForBlackout._id}/toggle-date`, {
        date: blackoutDateInput.trim(),
      });
      Toast.show({ type: 'success', text1: 'Doctor Availability Updated' });
      setDoctorForBlackout((prev) => ({ ...prev, disabledDates: res.data.disabledDates }));
      fetchDoctors();
    } catch (err) {
      Toast.show({ type: 'error', text1: 'Action Failed', text2: err.response?.data?.message });
    } finally {
      setTogglingDate(false);
    }
  };

  const handleDelete = (doc) => {
    Alert.alert('Delete Doctor', `Are you sure you want to delete ${doc.name}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await api.delete(`/users/doctors/${doc._id}`);
            Toast.show({ type: 'success', text1: 'Doctor Removed' });
            fetchDoctors();
          } catch (err) {
            Toast.show({ type: 'error', text1: 'Delete failed', text2: err.response?.data?.message });
          }
        },
      },
    ]);
  };

  const renderDoctorItem = ({ item }) => (
    <View style={styles.card}>
      <View style={styles.cardTop}>
        <Text style={styles.docName}>{item.name}</Text>
        <Text style={styles.docEmail}>{item.email}</Text>
      </View>
      <Text style={styles.docSpec}>{item.specialization || 'General Physician'} • {item.qualification || 'MBBS'}</Text>
      <Text style={styles.docDays}>Available Days: {item.availableDays ? item.availableDays.join(', ') : 'None'}</Text>
      <Text style={styles.docSlots}>Shifts: {item.shiftSlots ? item.shiftSlots.join(' | ') : 'Standard'}</Text>
      
      {item.disabledDates && item.disabledDates.length > 0 && (
        <Text style={styles.disabledDatesText}>
          Blocked Dates: {item.disabledDates.join(', ')}
        </Text>
      )}

      <View style={styles.actionRow}>
        <TouchableOpacity style={styles.editBtn} onPress={() => openEditModal(item)}>
          <Text style={styles.btnText}>Edit</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.blackoutBtn} onPress={() => openBlackoutModal(item)}>
          <Text style={[styles.btnText, { color: '#D97706' }]}>Block/Allow Date</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.deleteBtn} onPress={() => handleDelete(item)}>
          <Text style={[styles.btnText, { color: '#EF4444' }]}>Delete</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <HeaderBar title="Manage Doctors" />
      <View style={styles.bar}>
        <TouchableOpacity style={styles.createBtn} onPress={openCreateModal}>
          <Text style={styles.createBtnText}>+ Add New Doctor</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={doctors}
        keyExtractor={(item) => item._id}
        renderItem={renderDoctorItem}
        refreshing={refreshing}
        onRefresh={onRefresh}
        contentContainerStyle={styles.list}
      />

      {/* Create / Edit Doctor Modal */}
      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <ScrollView contentContainerStyle={styles.modalContent}>
            <Text style={styles.modalTitle}>{isEditing ? 'Edit Doctor' : 'Create Doctor'}</Text>

            <Text style={styles.label}>Full Name *</Text>
            <TextInput style={styles.input} value={name} onChangeText={setName} />

            {!isEditing && (
              <>
                <Text style={styles.label}>Email Address *</Text>
                <TextInput style={styles.input} value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />

                <Text style={styles.label}>Initial Password *</Text>
                <View style={styles.passwordRow}>
                  <TextInput
                    style={[styles.input, { flex: 1, marginBottom: 0 }]}
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry={!showPassword}
                  />
                  <TouchableOpacity
                    style={styles.eyeBtn}
                    onPress={() => setShowPassword((prev) => !prev)}
                  >
                    <Text>{showPassword ? '👁️' : '🙈'}</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}

            <Text style={styles.label}>Phone</Text>
            <TextInput style={styles.input} value={phone} onChangeText={setPhone} keyboardType="phone-pad" />

            <Text style={styles.label}>Specialization</Text>
            <TextInput style={styles.input} value={specialization} onChangeText={setSpecialization} />

            <Text style={styles.label}>Qualification</Text>
            <TextInput style={styles.input} value={qualification} onChangeText={setQualification} />

            <Text style={styles.label}>Available Days</Text>
            <View style={styles.daysRow}>
              {ALL_DAYS.map((day) => {
                const selected = availableDays.includes(day);
                return (
                  <TouchableOpacity
                    key={day}
                    style={[styles.chip, selected && styles.chipActive]}
                    onPress={() => toggleDay(day)}
                  >
                    <Text style={[styles.chipText, selected && styles.chipTextActive]}>
                      {day.substring(0, 3)}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.modalCancel} onPress={() => setModalVisible(false)}>
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalSave} onPress={handleSave} disabled={submitting}>
                {submitting ? <ActivityIndicator color="#fff" /> : <Text style={styles.modalSaveText}>Save</Text>}
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      </Modal>

      {/* Date Blackout Modal */}
      <Modal visible={blackoutModalVisible} animationType="fade" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.blackoutBox}>
            <Text style={styles.modalTitle}>Doctor Leave / Blackout Day</Text>
            <Text style={styles.modalSub}>
              Disable or re-enable appointment bookings for Dr. {doctorForBlackout?.name} on specific dates.
            </Text>

            <Text style={styles.label}>Enter Date (YYYY-MM-DD) to Toggle:</Text>
            <TextInput
              style={styles.input}
              value={blackoutDateInput}
              onChangeText={setBlackoutDateInput}
              placeholder="YYYY-MM-DD"
            />

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancel}
                onPress={() => setBlackoutModalVisible(false)}
              >
                <Text style={styles.modalCancelText}>Close</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalSave, togglingDate && { opacity: 0.7 }]}
                onPress={handleToggleBlackoutDate}
                disabled={togglingDate}
              >
                {togglingDate ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.modalSaveText}>Toggle Block</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  bar: { padding: 12, backgroundColor: '#FFFFFF', borderBottomWidth: 1, borderBottomColor: '#E2E8F0' },
  createBtn: { backgroundColor: '#2563EB', paddingVertical: 10, borderRadius: 8, alignItems: 'center' },
  createBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
  list: { padding: 12 },
  card: { backgroundColor: '#FFFFFF', borderRadius: 8, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: '#E2E8F0' },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between' },
  docName: { fontSize: 16, fontWeight: '700', color: '#0F172A' },
  docEmail: { fontSize: 12, color: '#64748B' },
  docSpec: { fontSize: 14, color: '#2563EB', marginTop: 4, fontWeight: '500' },
  docDays: { fontSize: 12, color: '#059669', marginTop: 3 },
  docSlots: { fontSize: 12, color: '#475569', marginTop: 2 },
  disabledDatesText: { fontSize: 12, color: '#DC2626', marginTop: 4 },
  actionRow: { flexDirection: 'row', gap: 8, marginTop: 12 },
  editBtn: { backgroundColor: '#EFF6FF', paddingVertical: 6, paddingHorizontal: 10, borderRadius: 6 },
  blackoutBtn: { backgroundColor: '#FEF3C7', paddingVertical: 6, paddingHorizontal: 10, borderRadius: 6 },
  deleteBtn: { backgroundColor: '#FEE2E2', paddingVertical: 6, paddingHorizontal: 10, borderRadius: 6 },
  btnText: { fontSize: 12, fontWeight: '600', color: '#2563EB' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 16 },
  modalContent: { backgroundColor: '#FFFFFF', borderRadius: 12, padding: 20 },
  blackoutBox: { backgroundColor: '#FFFFFF', borderRadius: 12, padding: 20 },
  modalTitle: { fontSize: 18, fontWeight: '700', color: '#0F172A', marginBottom: 6 },
  modalSub: { fontSize: 13, color: '#64748B', marginBottom: 14 },
  label: { fontSize: 13, fontWeight: '600', color: '#334155', marginTop: 8, marginBottom: 4 },
  input: { backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 8, fontSize: 14, marginBottom: 8 },
  passwordRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    marginBottom: 8,
  },
  eyeBtn: { padding: 10 },
  daysRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 6, marginBottom: 12 },
  chip: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 6, borderWidth: 1, borderColor: '#CBD5E1' },
  chipActive: { backgroundColor: '#2563EB', borderColor: '#2563EB' },
  chipText: { fontSize: 12, color: '#334155' },
  chipTextActive: { color: '#FFFFFF', fontWeight: '700' },
  modalActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 20 },
  modalCancel: { paddingVertical: 10, paddingHorizontal: 16, borderRadius: 6 },
  modalCancelText: { color: '#64748B', fontWeight: '600' },
  modalSave: { backgroundColor: '#2563EB', paddingVertical: 10, paddingHorizontal: 20, borderRadius: 6 },
  modalSaveText: { color: '#FFFFFF', fontWeight: '700' },
});

export default ManageDoctors;
