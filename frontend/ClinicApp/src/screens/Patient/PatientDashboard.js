import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { View, Text, FlatList, TextInput, TouchableOpacity, StyleSheet, ActivityIndicator, Image } from 'react-native';
import api from '../../api';
import { HeaderBar } from '../../components/HeaderBar';

// Memoized Doctor Row to adhere to Section 9 performance requirements
const DoctorCard = React.memo(({ item, onBook }) => {
  return (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <View style={styles.avatar}>
          {item.profilePic ? (
            <Image source={{ uri: item.profilePic }} style={styles.avatarImg} />
          ) : (
            <Text style={styles.avatarText}>{item.name?.charAt(0) || 'D'}</Text>
          )}
        </View>
        <View style={styles.info}>
          <Text style={styles.name}>{item.name}</Text>
          <Text style={styles.specialty}>{item.specialization || 'General Physician'}</Text>
          <Text style={styles.qualification}>{item.qualification || 'MBBS'}</Text>
          {item.availableDays && item.availableDays.length > 0 && (
            <Text style={styles.days}>Days: {item.availableDays.join(', ')}</Text>
          )}
        </View>
      </View>
      <TouchableOpacity style={styles.bookBtn} onPress={() => onBook(item)}>
        <Text style={styles.bookBtnText}>Book Appointment</Text>
      </TouchableOpacity>
    </View>
  );
});

const PatientDashboard = ({ navigation }) => {
  const [doctors, setDoctors] = useState([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // Debounce search input (300ms performance rule)
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 300);
    return () => clearTimeout(handler);
  }, [search]);

  const fetchDoctors = useCallback(async (pageNum = 1, isRefresh = false) => {
    try {
      if (pageNum === 1 && !isRefresh) setLoading(true);
      const res = await api.get('/users/doctors', {
        params: {
          page: pageNum,
          limit: 10,
          search: debouncedSearch.trim() || undefined,
        },
      });
      setDoctors((prev) => (pageNum === 1 ? res.data.data : [...prev, ...res.data.data]));
      setTotal(res.data.total);
      setPage(pageNum);
    } catch (err) {
      console.warn('Fetch doctors error:', err.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [debouncedSearch]);

  useEffect(() => {
    fetchDoctors(1);
  }, [fetchDoctors]);

  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    fetchDoctors(1, true);
  }, [fetchDoctors]);

  const handleLoadMore = useCallback(() => {
    if (!loading && doctors.length < total) {
      fetchDoctors(page + 1);
    }
  }, [loading, doctors.length, total, page, fetchDoctors]);

  const handleBook = useCallback((doctor) => {
    navigation.navigate('BookAppointment', { doctor });
  }, [navigation]);

  const renderItem = useCallback(({ item }) => (
    <DoctorCard item={item} onBook={handleBook} />
  ), [handleBook]);

  const keyExtractor = useCallback((item) => item._id, []);

  return (
    <View style={styles.container}>
      <HeaderBar title="Patient Portal" />
      <View style={styles.searchContainer}>
        <TextInput
          style={styles.searchInput}
          placeholder="Search by doctor or specialty..."
          placeholderTextColor="#94A3B8"
          value={search}
          onChangeText={setSearch}
        />
      </View>

      <FlatList
        data={doctors}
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
              <Text style={styles.emptyText}>No doctors found</Text>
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
  searchContainer: {
    padding: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  searchInput: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 14,
    color: '#0F172A',
  },
  listContent: {
    padding: 12,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  cardHeader: {
    flexDirection: 'row',
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#DBEAFE',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  avatarImg: {
    width: 50,
    height: 50,
    borderRadius: 25,
  },
  avatarText: {
    color: '#2563EB',
    fontSize: 20,
    fontWeight: '700',
  },
  info: {
    flex: 1,
  },
  name: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
  },
  specialty: {
    fontSize: 14,
    color: '#2563EB',
    marginTop: 2,
    fontWeight: '500',
  },
  qualification: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  days: {
    fontSize: 12,
    color: '#10B981',
    marginTop: 4,
  },
  bookBtn: {
    backgroundColor: '#2563EB',
    borderRadius: 6,
    paddingVertical: 10,
    alignItems: 'center',
    marginTop: 12,
  },
  bookBtnText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 14,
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

export default PatientDashboard;
