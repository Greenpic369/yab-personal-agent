import { useState, useCallback } from "react";
import {
  View,
  Text,
  FlatList,
  Pressable,
  TextInput,
  StyleSheet,
  Platform,
  Modal,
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

export default function TasksScreen() {
  const colors = useColors();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [filter, setFilter] = useState<FilterType>("all");
  const [showAddModal, setShowAddModal] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [isLoaded, setIsLoaded] = useState(false);

  // Load tasks from storage
  const loadTasks = useCallback(async () => {
    try {
      const stored = await AsyncStorage.getItem(STORAGE_KEY);
      if (stored) {
        setTasks(JSON.parse(stored));
      }
      setIsLoaded(true);
    } catch (error) {
      console.error("Failed to load tasks:", error);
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
  useState(() => {
    loadTasks();
  });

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

  const addTask = useCallback(() => {
    if (!newTaskTitle.trim()) return;

    if (Platform.OS !== "web") {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }

    const newTask: Task = {
      id: Date.now().toString(),
      title: newTaskTitle.trim(),
      completed: false,
      priority: "medium",
      createdAt: new Date().toISOString(),
    };

    const updated = [newTask, ...tasks];
    setTasks(updated);
    saveTasks(updated);
    setNewTaskTitle("");
    setShowAddModal(false);
  }, [newTaskTitle, tasks, saveTasks]);

  const deleteTask = useCallback(
    (id: string) => {
      if (Platform.OS !== "web") {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      }
      const updated = tasks.filter((t) => t.id !== id);
      setTasks(updated);
      saveTasks(updated);
    },
    [tasks, saveTasks]
  );

  const filteredTasks = tasks.filter((task) => {
    switch (filter) {
      case "completed":
        return task.completed;
      case "today":
        return !task.completed; // Simplified - would check actual date
      case "upcoming":
        return !task.completed;
      default:
        return true;
    }
  });

  const renderTask = useCallback(
    ({ item }: { item: Task }) => (
      <Pressable
        onPress={() => toggleTask(item.id)}
        style={({ pressed }) => [
          styles.taskItem,
          { backgroundColor: colors.surface, borderColor: colors.border },
          pressed && { opacity: 0.7 },
        ]}
      >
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
            <Text style={[styles.taskDue, { color: colors.muted }]}>Due: {item.dueDate}</Text>
          )}
        </View>
        <Pressable
          onPress={() => deleteTask(item.id)}
          style={({ pressed }) => [styles.deleteButton, pressed && { opacity: 0.5 }]}
        >
          <IconSymbol name="trash.fill" size={18} color={colors.error} />
        </Pressable>
      </Pressable>
    ),
    [colors, toggleTask, deleteTask]
  );

  const FilterTab = ({ type, label }: { type: FilterType; label: string }) => (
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
      </Text>
    </Pressable>
  );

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
        <FilterTab type="all" label="All" />
        <FilterTab type="today" label="Today" />
        <FilterTab type="upcoming" label="Upcoming" />
        <FilterTab type="completed" label="Completed" />
      </View>

      {/* Task List */}
      <FlatList
        data={filteredTasks}
        renderItem={renderTask}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <IconSymbol name="checkmark.circle.fill" size={48} color={colors.muted} />
            <Text style={[styles.emptyText, { color: colors.muted }]}>
              {filter === "completed" ? "No completed tasks" : "No tasks yet"}
            </Text>
            <Text style={[styles.emptySubtext, { color: colors.muted }]}>
              Tap + to add a new task
            </Text>
          </View>
        }
      />

      {/* Add Task Modal */}
      <Modal visible={showAddModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.background }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.foreground }]}>New Task</Text>
              <Pressable onPress={() => setShowAddModal(false)}>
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
              returnKeyType="done"
              onSubmitEditing={addTask}
            />
            <Pressable
              onPress={addTask}
              disabled={!newTaskTitle.trim()}
              style={[
                styles.modalButton,
                { backgroundColor: newTaskTitle.trim() ? colors.primary : colors.surface },
              ]}
            >
              <Text style={[styles.modalButtonText, { color: newTaskTitle.trim() ? "#FFFFFF" : colors.muted }]}>
                Add Task
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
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
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 16,
  },
  filterTabText: {
    fontSize: 14,
    fontWeight: "500",
  },
  listContent: {
    padding: 16,
    gap: 10,
  },
  taskItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    gap: 12,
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
    marginBottom: 16,
  },
  modalButton: {
    borderRadius: 12,
    padding: 16,
    alignItems: "center",
  },
  modalButtonText: {
    fontSize: 16,
    fontWeight: "600",
  },
});
