import React, { useMemo } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';

const DAYS_HEADER = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const MonthCalendar = ({ availableDays = [], disabledDates = [], selectedDate, onSelectDate }) => {
  const { currentMonthName, daysInMonth, startDayOfWeek, todayDateNumber, year, month } = useMemo(() => {
    const now = new Date();
    const y = now.getFullYear();
    const m = now.getMonth(); // 0-indexed
    const monthName = now.toLocaleString('default', { month: 'long', year: 'numeric' });

    // Number of days in current month
    const totalDays = new Date(y, m + 1, 0).getDate();
    // First day of current month (0=Sun, 1=Mon, ...)
    const firstDay = new Date(y, m, 1).getDay();

    return {
      currentMonthName: monthName,
      daysInMonth: totalDays,
      startDayOfWeek: firstDay,
      todayDateNumber: now.getDate(),
      year: y,
      month: m,
    };
  }, []);

  // Format date helper: "YYYY-MM-DD"
  const getFormattedDate = (dayNum) => {
    const mm = String(month + 1).padStart(2, '0');
    const dd = String(dayNum).padStart(2, '0');
    return `${year}-${mm}-${dd}`;
  };

  // Build grid of day cells
  const gridCells = useMemo(() => {
    const cells = [];
    // Padding before day 1
    for (let i = 0; i < startDayOfWeek; i++) {
      cells.push({ empty: true, key: `pad-${i}` });
    }

    for (let dayNum = 1; dayNum <= daysInMonth; dayNum++) {
      const dateStr = getFormattedDate(dayNum);
      const dayDate = new Date(year, month, dayNum);
      const dayOfWeekName = DAY_NAMES[dayDate.getDay()];

      // Check restrictions:
      // 1. Cannot book past days
      const isPast = dayNum < todayDateNumber;
      // 2. Must be in doctor's availableDays
      const isDoctorAvailable = availableDays.includes(dayOfWeekName);
      // 3. Must not be in doctor's disabledDates
      const isDisabledByAdmin = disabledDates.includes(dateStr);

      const selectable = !isPast && isDoctorAvailable && !isDisabledByAdmin;
      const isSelected = selectedDate === dateStr;

      cells.push({
        empty: false,
        key: `day-${dayNum}`,
        dayNum,
        dateStr,
        selectable,
        isSelected,
      });
    }

    return cells;
  }, [daysInMonth, startDayOfWeek, todayDateNumber, year, month, availableDays, disabledDates, selectedDate]);

  return (
    <View style={styles.calendarContainer}>
      <Text style={styles.monthHeader}>{currentMonthName}</Text>
      <Text style={styles.helperNotice}>Booking restricted strictly to current month</Text>

      <View style={styles.daysHeaderRow}>
        {DAYS_HEADER.map((d) => (
          <Text key={d} style={styles.dayHeaderCell}>{d}</Text>
        ))}
      </View>

      <View style={styles.grid}>
        {gridCells.map((cell) => {
          if (cell.empty) {
            return <View key={cell.key} style={styles.cellEmpty} />;
          }

          return (
            <TouchableOpacity
              key={cell.key}
              style={[
                styles.cell,
                !cell.selectable && styles.cellDisabled,
                cell.isSelected && styles.cellSelected,
              ]}
              disabled={!cell.selectable}
              onPress={() => onSelectDate(cell.dateStr)}
            >
              <Text
                style={[
                  styles.cellText,
                  !cell.selectable && styles.cellTextDisabled,
                  cell.isSelected && styles.cellTextSelected,
                ]}
              >
                {cell.dayNum}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  calendarContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 16,
  },
  monthHeader: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
    textAlign: 'center',
  },
  helperNotice: {
    fontSize: 11,
    color: '#64748B',
    textAlign: 'center',
    marginTop: 2,
    marginBottom: 10,
  },
  daysHeaderRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    paddingBottom: 6,
    marginBottom: 6,
  },
  dayHeaderCell: {
    flex: 1,
    textAlign: 'center',
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  cellEmpty: {
    width: '14.28%',
    height: 38,
  },
  cell: {
    width: '14.28%',
    height: 38,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 6,
    marginVertical: 1,
  },
  cellDisabled: {
    backgroundColor: '#F8FAFC',
    opacity: 0.35,
  },
  cellSelected: {
    backgroundColor: '#2563EB',
  },
  cellText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1E293B',
  },
  cellTextDisabled: {
    color: '#94A3B8',
  },
  cellTextSelected: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
});

export default MonthCalendar;
