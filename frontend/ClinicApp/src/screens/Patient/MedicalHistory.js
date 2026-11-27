import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, FlatList, StyleSheet, ActivityIndicator } from 'react-native';
import api from '../../api';
import { HeaderBar } from '../../components/HeaderBar';

const MedicalRecordCard = React.memo(({ item }) => {
  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <Text style={styles.docName}>{item.doctor?.name || 'Dr. Practitioner'}</Text>
        <Text style={styles.dateText}>
          {new Date(item.createdAt).toLocaleDateString()}
        </Text>
      </View>
      <Text style={styles.docSpec}>{item.doctor?.specialization || 'General Physician'}</Text>

      <View style={styles.section}>
        <Text style={styles.label}>Diagnosis:</Text>
        <Text style={styles.value}>{item.diagnosis}</Text>
      </View>

      {item.notes ? (
        <View style={styles.section}>
          <Text style={styles.label}>Clinical Notes:</Text>
          <Text style={styles.value}>{item.notes}</Text>
        </View>
      ) : null}

      {item.prescription && item.prescription.length > 0 && (
        <View style={styles.prescriptionSection}>
          <Text style={styles.prescriptionTitle}>Prescription:</Text>
          {item.prescription.map((rx, idx) => (
            <View key={idx} style={styles.rxItem}>
              <Text style={styles.rxMedicine}>• {rx.medicine}</Text>
              <Text style={styles.rxDetails}>
                Dosage: {rx.dosage || 'N/A'} | Freq: {rx.frequency || 'N/A'} | Duration: {rx.duration || 'N/A'}
              </Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );
});

const MedicalHistory = () => {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);

  const fetchRecords = useCallback(async (pageNum = 1, isRefresh = false) => {
    try {
      if (pageNum === 1 && !isRefresh) setLoading(true);
      const res = await api.get('/medical-records/my', {
        params: { page: pageNum, limit: 10 },
      });
      setRecords((prev) => (pageNum === 1 ? res.data.data : [...prev, ...res.data.data]));
      setTotal(res.data.total);
      setPage(pageNum);
    } catch (err) {
      console.warn('Fetch records error:', err.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchRecords(1);
  }, [fetchRecords]);

  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    fetchRecords(1, true);
  }, [fetchRecords]);

  const handleLoadMore = useCallback(() => {
    if (!loading && records.length < total) {
      fetchRecords(page + 1);
    }
  }, [loading, records.length, total, page, fetchRecords]);

  const renderItem = useCallback(({ item }) => <MedicalRecordCard item={item} />, []);
  const keyExtractor = useCallback((item) => item._id, []);

  return (
    <View style={styles.container}>
      <HeaderBar title="Medical History" />
      <FlatList
        data={records}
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
              <Text style={styles.emptyText}>No medical records found</Text>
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
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  docName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
  },
  dateText: {
    fontSize: 12,
    color: '#64748B',
  },
  docSpec: {
    fontSize: 13,
    color: '#2563EB',
    marginTop: 2,
    marginBottom: 8,
  },
  section: {
    marginTop: 6,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: '#334155',
  },
  value: {
    fontSize: 13,
    color: '#475569',
    marginTop: 1,
  },
  prescriptionSection: {
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  prescriptionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#047857',
    marginBottom: 4,
  },
  rxItem: {
    marginBottom: 4,
    paddingLeft: 4,
  },
  rxMedicine: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1E293B',
  },
  rxDetails: {
    fontSize: 12,
    color: '#64748B',
    marginLeft: 10,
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

export default MedicalHistory;
