import { useState, useCallback, useEffect } from "react";
import {
  View,
  Text,
  FlatList,
  Pressable,
  TextInput,
  StyleSheet,
  Platform,
  Modal,
  ActivityIndicator,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Haptics from "expo-haptics";

import { ScreenContainer } from "@/components/screen-container";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useColors } from "@/hooks/use-colors";

interface Task {
  id: string;
  title: string;
  description?: string;
  completed: boolean;
  dueDate?: string;
  priority: "low" | "medium" | "high";
  createdAt: string;
}

const STORAGE_KEY = "@yab_tasks";

type FilterType = "all" | "today" | "upcoming" | "completed";

// Date helper functions
function getStartOfDay(date: Date): Date {
  const result = new Date(date);
  result.setHours(0, 0, 0, 0);
  return result;
}

function getEndOfDay(date: Date): Date {
  const result = new Date(date);
  result.setHours(23, 59, 59, 999);
  return result;
}

function isToday(dateStr: string): boolean {
  const date = new Date(dateStr);
  const today = getStartOfDay(new Date());
  const endOfToday = getEndOfDay(new Date());
  return date >= today && date <= endOfToday;
}

function isUpcoming(dateStr: string): boolean {
  const date = new Date(dateStr);
  const tomorrow = getStartOfDay(new Date());
  tomorrow.setDate(tomorrow.getDate() + 1);
  return date >= tomorrow;
}

function isPastDue(dateStr: string): boolean {
  const date = new Date(dateStr);
  const today = getStartOfDay(new Date());
  return date < today;
}

export default function TasksScreen() {
  const colors = useColors();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [filter, setFilter] = useState<FilterType>("all");
  const [showAddModal, setShowAddModal] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [newTaskDueDate, setNewTaskDueDate] = useState("");
  const [newTaskPriority, setNewTaskPriority] = useState<Task["priority"]>("medium");
  const [isLoaded, setIsLoaded] = useState(false);
  const [isDeleting, setIsDeleting] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Load tasks from storage
  const loadTasks = useCallback(async () => {
    try {
      const stored = await AsyncStorage.getItem(STORAGE_KEY);
      if (stored) {
        setTasks(JSON.parse(stored));
      }
    } catch (error) {
      console.error("Failed to load tasks:", error);
    } finally {
      setIsLoaded(true);
    }
  }, []);

  // Save tasks to storage
  const saveTasks = useCallback(async (newTasks: Task[]) => {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(newTasks));
    } catch (error) {
      console.error("Failed to save tasks:", error);
    }
  }, []);

  // Load tasks on mount
  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  const toggleTask = useCallback(
    (id: string) => {
      if (Platform.OS !== "web") {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
      const updated = tasks.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t));
      setTasks(updated);
      saveTasks(updated);
    },
    [tasks, saveTasks]
  );

  const addTask = useCallback(async () => {
    if (!newTaskTitle.trim() || isSaving) return;

    setIsSaving(true);

    if (Platform.OS !== "web") {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }

    const newTask: Task = {
      id: Date.now().toString(),
      title: newTaskTitle.trim(),
      completed: false,
      priority: newTaskPriority,
      dueDate: newTaskDueDate || undefined,
      createdAt: new Date().toISOString(),
    };

    const updated = [newTask, ...tasks];
    setTasks(updated);
    await saveTasks(updated);

    // Reset form
    setNewTaskTitle("");
    setNewTaskDueDate("");
    setNewTaskPriority("medium");
    setShowAddModal(false);
    setIsSaving(false);
  }, [newTaskTitle, newTaskDueDate, newTaskPriority, tasks, saveTasks, isSaving]);

  const deleteTask = useCallback(
    async (id: string) => {
      if (isDeleting) return;

      setIsDeleting(id);

      if (Platform.OS !== "web") {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      }

      const updated = tasks.filter((t) => t.id !== id);
      setTasks(updated);
      await saveTasks(updated);

      setIsDeleting(null);
    },
    [tasks, saveTasks, isDeleting]
  );

  // Fixed filtering logic with proper date handling
  const filteredTasks = tasks.filter((task) => {
    switch (filter) {
      case "completed":
        return task.completed;

      case "today":
        // Show incomplete tasks due today OR incomplete tasks without a due date
        if (task.completed) return false;
        if (!task.dueDate) return false; // Only show tasks with due dates in "Today"
        return isToday(task.dueDate) || isPastDue(task.dueDate); // Include overdue

      case "upcoming":
        // Show incomplete tasks due in the future
        if (task.completed) return false;
        if (!task.dueDate) return false;
        return isUpcoming(task.dueDate);

      default: // "all"
        return true;
    }
  });

  // Sort tasks: incomplete first, then by due date, then by creation date
  const sortedTasks = [...filteredTasks].sort((a, b) => {
    // Completed tasks go to the bottom
    if (a.completed !== b.completed) {
      return a.completed ? 1 : -1;
    }

    // Sort by due date (tasks with due dates first, earlier dates first)
    if (a.dueDate && b.dueDate) {
      return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
    }
    if (a.dueDate && !b.dueDate) return -1;
    if (!a.dueDate && b.dueDate) return 1;

    // Sort by creation date (newer first)
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  const getPriorityColor = (priority: Task["priority"]) => {
    switch (priority) {
      case "high":
        return colors.error;
      case "medium":
        return colors.warning ?? colors.primary;
      case "low":
        return colors.muted;
    }
  };

  const formatDueDate = (dateStr: string) => {
    const date = new Date(dateStr);
    const today = new Date();

    if (isToday(dateStr)) {
      return "Today";
    }

    if (isPastDue(dateStr)) {
      return `Overdue: ${date.toLocaleDateString()}`;
    }

    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    if (date >= getStartOfDay(tomorrow) && date <= getEndOfDay(tomorrow)) {
      return "Tomorrow";
    }

    return date.toLocaleDateString();
  };

  const renderTask = useCallback(
    ({ item }: { item: Task }) => {
      const isCurrentlyDeleting = isDeleting === item.id;
      const isOverdue = item.dueDate && isPastDue(item.dueDate) && !item.completed;

      return (
        <Pressable
          onPress={() => toggleTask(item.id)}
          disabled={isCurrentlyDeleting}
          style={({ pressed }) => [
            styles.taskItem,
            {
              backgroundColor: colors.surface,
              borderColor: isOverdue ? colors.error : colors.border,
              borderWidth: isOverdue ? 1.5 : 1,
            },
            pressed && { opacity: 0.7 },
            isCurrentlyDeleting && { opacity: 0.5 },
          ]}
        >
          <View style={styles.priorityIndicator}>
            <View
              style={[
                styles.priorityDot,
                { backgroundColor: getPriorityColor(item.priority) },
              ]}
            />
          </View>

          <View
            style={[
              styles.checkbox,
              {
                borderColor: item.completed ? colors.success : colors.border,
                backgroundColor: item.completed ? colors.success : "transparent",
              },
            ]}
          >
            {item.completed && <IconSymbol name="checkmark" size={14} color="#FFFFFF" />}
          </View>

          <View style={styles.taskContent}>
            <Text
              style={[
                styles.taskTitle,
                { color: colors.foreground },
                item.completed && { textDecorationLine: "line-through", color: colors.muted },
              ]}
            >
              {item.title}
            </Text>
            {item.dueDate && (
              <Text
                style={[
                  styles.taskDue,
                  { color: isOverdue ? colors.error : colors.muted },
                ]}
              >
                {formatDueDate(item.dueDate)}
              </Text>
            )}
          </View>

          <Pressable
            onPress={() => deleteTask(item.id)}
            disabled={isCurrentlyDeleting}
            style={({ pressed }) => [styles.deleteButton, pressed && { opacity: 0.5 }]}
          >
            {isCurrentlyDeleting ? (
              <ActivityIndicator size="small" color={colors.error} />
            ) : (
              <IconSymbol name="trash.fill" size={18} color={colors.error} />
            )}
          </Pressable>
        </Pressable>
      );
    },
    [colors, toggleTask, deleteTask, isDeleting]
  );

  const FilterTab = ({ type, label, count }: { type: FilterType; label: string; count?: number }) => (
    <Pressable
      onPress={() => setFilter(type)}
      style={[
        styles.filterTab,
        filter === type && { backgroundColor: colors.primary },
      ]}
    >
      <Text
        style={[
          styles.filterTabText,
          { color: filter === type ? "#FFFFFF" : colors.muted },
        ]}
      >
        {label}
        {count !== undefined && count > 0 && ` (${count})`}
      </Text>
    </Pressable>
  );

  // Calculate counts for filter tabs
  const counts = {
    all: tasks.length,
    today: tasks.filter((t) => !t.completed && t.dueDate && (isToday(t.dueDate) || isPastDue(t.dueDate))).length,
    upcoming: tasks.filter((t) => !t.completed && t.dueDate && isUpcoming(t.dueDate)).length,
    completed: tasks.filter((t) => t.completed).length,
  };

  if (!isLoaded) {
    return (
      <ScreenContainer edges={["top", "left", "right"]} containerClassName="bg-background">
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer edges={["top", "left", "right"]} containerClassName="bg-background">
      {/* Header */}
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>Tasks</Text>
        <Pressable
          onPress={() => setShowAddModal(true)}
          style={({ pressed }) => [
            styles.addButton,
            { backgroundColor: colors.primary },
            pressed && { transform: [{ scale: 0.95 }] },
          ]}
        >
          <IconSymbol name="plus" size={20} color="#FFFFFF" />
        </Pressable>
      </View>

      {/* Filter Tabs */}
      <View style={styles.filterContainer}>
        <FilterTab type="all" label="All" count={counts.all} />
        <FilterTab type="today" label="Today" count={counts.today} />
        <FilterTab type="upcoming" label="Upcoming" count={counts.upcoming} />
        <FilterTab type="completed" label="Done" count={counts.completed} />
      </View>

      {/* Task List */}
      <FlatList
        data={sortedTasks}
        renderItem={renderTask}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        keyboardDismissMode="on-drag"
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <IconSymbol name="checkmark.circle.fill" size={48} color={colors.muted} />
            <Text style={[styles.emptyText, { color: colors.muted }]}>
              {filter === "completed"
                ? "No completed tasks"
                : filter === "today"
                ? "No tasks due today"
                : filter === "upcoming"
                ? "No upcoming tasks"
                : "No tasks yet"}
            </Text>
            <Text style={[styles.emptySubtext, { color: colors.muted }]}>
              {filter === "all" ? "Tap + to add a new task" : "Tasks will appear here when added"}
            </Text>
          </View>
        }
      />

      {/* Add Task Modal */}
      <Modal visible={showAddModal} animationType="slide" transparent>
        <Pressable
          style={styles.modalOverlay}
          onPress={() => !isSaving && setShowAddModal(false)}
        >
          <Pressable
            style={[styles.modalContent, { backgroundColor: colors.background }]}
            onPress={(e) => e.stopPropagation()}
          >
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.foreground }]}>New Task</Text>
              <Pressable onPress={() => !isSaving && setShowAddModal(false)} disabled={isSaving}>
                <IconSymbol name="xmark" size={24} color={colors.muted} />
              </Pressable>
            </View>

            <TextInput
              style={[
                styles.modalInput,
                { backgroundColor: colors.surface, color: colors.foreground, borderColor: colors.border },
              ]}
              placeholder="What needs to be done?"
              placeholderTextColor={colors.muted}
              value={newTaskTitle}
              onChangeText={setNewTaskTitle}
              autoFocus
              returnKeyType="next"
              editable={!isSaving}
            />

            <TextInput
              style={[
                styles.modalInput,
                { backgroundColor: colors.surface, color: colors.foreground, borderColor: colors.border },
              ]}
              placeholder="Due date (YYYY-MM-DD) - optional"
              placeholderTextColor={colors.muted}
              value={newTaskDueDate}
              onChangeText={setNewTaskDueDate}
              keyboardType="numbers-and-punctuation"
              editable={!isSaving}
            />

            {/* Priority selector */}
            <View style={styles.prioritySelector}>
              <Text style={[styles.priorityLabel, { color: colors.muted }]}>Priority:</Text>
              {(["low", "medium", "high"] as const).map((p) => (
                <Pressable
                  key={p}
                  onPress={() => setNewTaskPriority(p)}
                  disabled={isSaving}
                  style={[
                    styles.priorityOption,
                    {
                      backgroundColor: newTaskPriority === p ? getPriorityColor(p) : colors.surface,
                      borderColor: getPriorityColor(p),
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.priorityOptionText,
                      { color: newTaskPriority === p ? "#FFFFFF" : colors.foreground },
                    ]}
                  >
                    {p.charAt(0).toUpperCase() + p.slice(1)}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Pressable
              onPress={addTask}
              disabled={!newTaskTitle.trim() || isSaving}
              style={[
                styles.modalButton,
                { backgroundColor: newTaskTitle.trim() && !isSaving ? colors.primary : colors.surface },
              ]}
            >
              {isSaving ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text
                  style={[
                    styles.modalButtonText,
                    { color: newTaskTitle.trim() ? "#FFFFFF" : colors.muted },
                  ]}
                >
                  Add Task
                </Text>
              )}
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 0.5,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: "700",
  },
  addButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: "center",
    alignItems: "center",
  },
  filterContainer: {
    flexDirection: "row",
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 8,
  },
  filterTab: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 16,
  },
  filterTabText: {
    fontSize: 13,
    fontWeight: "500",
  },
  listContent: {
    padding: 16,
    gap: 10,
    flexGrow: 1,
  },
  taskItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    borderRadius: 12,
    gap: 10,
  },
  priorityIndicator: {
    width: 4,
    height: "100%",
    justifyContent: "center",
  },
  priorityDot: {
    width: 4,
    height: 24,
    borderRadius: 2,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    justifyContent: "center",
    alignItems: "center",
  },
  taskContent: {
    flex: 1,
  },
  taskTitle: {
    fontSize: 16,
    fontWeight: "500",
  },
  taskDue: {
    fontSize: 13,
    marginTop: 2,
  },
  deleteButton: {
    padding: 4,
    minWidth: 30,
    alignItems: "center",
  },
  emptyContainer: {
    alignItems: "center",
    paddingVertical: 60,
    gap: 8,
  },
  emptyText: {
    fontSize: 16,
    fontWeight: "500",
    marginTop: 8,
  },
  emptySubtext: {
    fontSize: 14,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },
  modalContent: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    paddingBottom: 40,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "600",
  },
  modalInput: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
    fontSize: 16,
    marginBottom: 12,
  },
  prioritySelector: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 16,
  },
  priorityLabel: {
    fontSize: 14,
    fontWeight: "500",
  },
  priorityOption: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
  },
  priorityOptionText: {
    fontSize: 13,
    fontWeight: "500",
  },
  modalButton: {
    borderRadius: 12,
    padding: 16,
    alignItems: "center",
    minHeight: 52,
    justifyContent: "center",
  },
  modalButtonText: {
    fontSize: 16,
    fontWeight: "600",
  },
});
