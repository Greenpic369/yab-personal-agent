import { useState, useCallback, useMemo } from "react";
import {
  View,
  Text,
  FlatList,
  Pressable,
  StyleSheet,
  ScrollView,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";

import { ScreenContainer } from "@/components/screen-container";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useColors } from "@/hooks/use-colors";

interface CalendarEvent {
  id: string;
  title: string;
  date: string;
  startTime: string;
  endTime: string;
  location?: string;
  color: string;
}

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];

// Sample events for demonstration
const SAMPLE_EVENTS: CalendarEvent[] = [
  {
    id: "1",
    title: "Team Standup",
    date: new Date().toISOString().split("T")[0],
    startTime: "09:00",
    endTime: "09:30",
    color: "#006847",
  },
  {
    id: "2",
    title: "Project Review",
    date: new Date().toISOString().split("T")[0],
    startTime: "14:00",
    endTime: "15:00",
    location: "Conference Room A",
    color: "#CE1126",
  },
  {
    id: "3",
    title: "Lunch with Client",
    date: new Date(Date.now() + 86400000).toISOString().split("T")[0],
    startTime: "12:00",
    endTime: "13:30",
    location: "Downtown Cafe",
    color: "#0a7ea4",
  },
];

export default function CalendarScreen() {
  const colors = useColors();
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [events] = useState<CalendarEvent[]>(SAMPLE_EVENTS);

  const daysInMonth = useMemo(() => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const totalDays = new Date(year, month + 1, 0).getDate();

    const days: (number | null)[] = [];
    for (let i = 0; i < firstDay; i++) {
      days.push(null);
    }
    for (let i = 1; i <= totalDays; i++) {
      days.push(i);
    }
    return days;
  }, [currentMonth]);

  const selectedDateStr = useMemo(() => {
    return selectedDate.toISOString().split("T")[0];
  }, [selectedDate]);

  const todayEvents = useMemo(() => {
    return events.filter((e) => e.date === selectedDateStr);
  }, [events, selectedDateStr]);

  const hasEventOnDay = useCallback(
    (day: number) => {
      const dateStr = new Date(
        currentMonth.getFullYear(),
        currentMonth.getMonth(),
        day
      ).toISOString().split("T")[0];
      return events.some((e) => e.date === dateStr);
    },
    [currentMonth, events]
  );

  const isToday = useCallback(
    (day: number) => {
      const today = new Date();
      return (
        day === today.getDate() &&
        currentMonth.getMonth() === today.getMonth() &&
        currentMonth.getFullYear() === today.getFullYear()
      );
    },
    [currentMonth]
  );

  const isSelected = useCallback(
    (day: number) => {
      return (
        day === selectedDate.getDate() &&
        currentMonth.getMonth() === selectedDate.getMonth() &&
        currentMonth.getFullYear() === selectedDate.getFullYear()
      );
    },
    [currentMonth, selectedDate]
  );

  const navigateMonth = (direction: number) => {
    setCurrentMonth(
      new Date(currentMonth.getFullYear(), currentMonth.getMonth() + direction, 1)
    );
  };

  const selectDay = (day: number) => {
    setSelectedDate(
      new Date(currentMonth.getFullYear(), currentMonth.getMonth(), day)
    );
  };

  const renderEvent = useCallback(
    ({ item }: { item: CalendarEvent }) => (
      <View style={[styles.eventCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={[styles.eventColorBar, { backgroundColor: item.color }]} />
        <View style={styles.eventContent}>
          <Text style={[styles.eventTime, { color: colors.muted }]}>
            {item.startTime} - {item.endTime}
          </Text>
          <Text style={[styles.eventTitle, { color: colors.foreground }]}>{item.title}</Text>
          {item.location && (
            <Text style={[styles.eventLocation, { color: colors.muted }]}>📍 {item.location}</Text>
          )}
        </View>
      </View>
    ),
    [colors]
  );

  return (
    <ScreenContainer edges={["top", "left", "right"]} containerClassName="bg-background">
      {/* Header */}
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>Calendar</Text>
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Month Navigation */}
        <View style={styles.monthNav}>
          <Pressable
            onPress={() => navigateMonth(-1)}
            style={({ pressed }) => [styles.navButton, pressed && { opacity: 0.5 }]}
          >
            <IconSymbol name="chevron.left" size={24} color={colors.foreground} />
          </Pressable>
          <Text style={[styles.monthTitle, { color: colors.foreground }]}>
            {MONTHS[currentMonth.getMonth()]} {currentMonth.getFullYear()}
          </Text>
          <Pressable
            onPress={() => navigateMonth(1)}
            style={({ pressed }) => [styles.navButton, pressed && { opacity: 0.5 }]}
          >
            <IconSymbol name="chevron.right" size={24} color={colors.foreground} />
          </Pressable>
        </View>

        {/* Day Headers */}
        <View style={styles.dayHeaders}>
          {DAYS.map((day) => (
            <Text key={day} style={[styles.dayHeader, { color: colors.muted }]}>
              {day}
            </Text>
          ))}
        </View>

        {/* Calendar Grid */}
        <View style={styles.calendarGrid}>
          {daysInMonth.map((day, index) => (
            <Pressable
              key={index}
              onPress={() => day && selectDay(day)}
              disabled={!day}
              style={[
                styles.dayCell,
              day && isSelected(day) ? { backgroundColor: colors.primary } : null,
              day && isToday(day) && !isSelected(day) ? { borderColor: colors.primary, borderWidth: 2 } : null,
              ]}
            >
              {day && (
                <>
                  <Text
                    style={[
                      styles.dayText,
                      { color: isSelected(day) ? "#FFFFFF" : colors.foreground },
                    ]}
                  >
                    {day}
                  </Text>
                  {hasEventOnDay(day) && (
                    <View
                      style={[
                        styles.eventDot,
                        { backgroundColor: isSelected(day) ? "#FFFFFF" : colors.secondary },
                      ]}
                    />
                  )}
                </>
              )}
            </Pressable>
          ))}
        </View>

        {/* Selected Date Events */}
        <View style={styles.eventsSection}>
          <Text style={[styles.eventsSectionTitle, { color: colors.foreground }]}>
            {selectedDate.toLocaleDateString("en-US", {
              weekday: "long",
              month: "long",
              day: "numeric",
            })}
          </Text>

          {todayEvents.length > 0 ? (
            todayEvents.map((event) => (
              <View key={event.id}>
                {renderEvent({ item: event })}
              </View>
            ))
          ) : (
            <View style={styles.noEvents}>
              <Text style={[styles.noEventsText, { color: colors.muted }]}>
                No events scheduled
              </Text>
            </View>
          )}
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 0.5,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: "700",
  },
  monthNav: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  navButton: {
    padding: 8,
  },
  monthTitle: {
    fontSize: 18,
    fontWeight: "600",
  },
  dayHeaders: {
    flexDirection: "row",
    paddingHorizontal: 8,
  },
  dayHeader: {
    flex: 1,
    textAlign: "center",
    fontSize: 13,
    fontWeight: "500",
    paddingVertical: 8,
  },
  calendarGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    paddingHorizontal: 8,
  },
  dayCell: {
    width: "14.28%",
    aspectRatio: 1,
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 20,
  },
  dayText: {
    fontSize: 16,
    fontWeight: "500",
  },
  eventDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginTop: 2,
  },
  eventsSection: {
    padding: 16,
    marginTop: 8,
  },
  eventsSectionTitle: {
    fontSize: 18,
    fontWeight: "600",
    marginBottom: 12,
  },
  eventCard: {
    flexDirection: "row",
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 10,
    overflow: "hidden",
  },
  eventColorBar: {
    width: 4,
  },
  eventContent: {
    flex: 1,
    padding: 12,
  },
  eventTime: {
    fontSize: 13,
    marginBottom: 4,
  },
  eventTitle: {
    fontSize: 16,
    fontWeight: "500",
  },
  eventLocation: {
    fontSize: 13,
    marginTop: 4,
  },
  noEvents: {
    paddingVertical: 24,
    alignItems: "center",
  },
  noEventsText: {
    fontSize: 15,
  },
});
