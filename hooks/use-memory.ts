import { useState, useEffect, useCallback } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";

const MEMORY_KEY = "@yab_memory";
const PREFERENCES_KEY = "@yab_preferences";

export interface ConversationMemory {
  id: string;
  summary: string;
  topics: string[];
  timestamp: string;
}

export interface UserPreferences {
  name?: string;
  timezone?: string;
  workHours?: { start: string; end: string };
  preferredChannels?: string[];
  notificationStyle?: "minimal" | "detailed";
  voiceEnabled?: boolean;
  proactiveNotifications?: boolean;
  persistentMemory?: boolean;
}

interface MemoryState {
  conversations: ConversationMemory[];
  preferences: UserPreferences;
  isLoaded: boolean;
}

export function useMemory() {
  const [state, setState] = useState<MemoryState>({
    conversations: [],
    preferences: {
      proactiveNotifications: true,
      persistentMemory: true,
      voiceEnabled: false,
    },
    isLoaded: false,
  });

  // Load memory from storage
  useEffect(() => {
    const loadMemory = async () => {
      try {
        const [memoryStr, prefsStr] = await Promise.all([
          AsyncStorage.getItem(MEMORY_KEY),
          AsyncStorage.getItem(PREFERENCES_KEY),
        ]);

        setState({
          conversations: memoryStr ? JSON.parse(memoryStr) : [],
          preferences: prefsStr
            ? JSON.parse(prefsStr)
            : {
                proactiveNotifications: true,
                persistentMemory: true,
                voiceEnabled: false,
              },
          isLoaded: true,
        });
      } catch (error) {
        console.error("Failed to load memory:", error);
        setState((prev) => ({ ...prev, isLoaded: true }));
      }
    };

    loadMemory();
  }, []);

  // Save conversation memory
  const saveConversation = useCallback(
    async (memory: Omit<ConversationMemory, "id" | "timestamp">) => {
      const newMemory: ConversationMemory = {
        id: Date.now().toString(),
        timestamp: new Date().toISOString(),
        ...memory,
      };

      const updated = [newMemory, ...state.conversations].slice(0, 100); // Keep last 100

      try {
        await AsyncStorage.setItem(MEMORY_KEY, JSON.stringify(updated));
        setState((prev) => ({ ...prev, conversations: updated }));
      } catch (error) {
        console.error("Failed to save conversation memory:", error);
      }
    },
    [state.conversations]
  );

  // Update preferences
  const updatePreferences = useCallback(
    async (updates: Partial<UserPreferences>) => {
      const updated = { ...state.preferences, ...updates };

      try {
        await AsyncStorage.setItem(PREFERENCES_KEY, JSON.stringify(updated));
        setState((prev) => ({ ...prev, preferences: updated }));
      } catch (error) {
        console.error("Failed to save preferences:", error);
      }
    },
    [state.preferences]
  );

  // Clear all memory
  const clearMemory = useCallback(async () => {
    try {
      await AsyncStorage.multiRemove([MEMORY_KEY, PREFERENCES_KEY]);
      setState({
        conversations: [],
        preferences: {
          proactiveNotifications: true,
          persistentMemory: true,
          voiceEnabled: false,
        },
        isLoaded: true,
      });
    } catch (error) {
      console.error("Failed to clear memory:", error);
    }
  }, []);

  // Get context for AI conversations
  const getContext = useCallback(() => {
    if (!state.preferences.persistentMemory) {
      return "";
    }

    const recentConversations = state.conversations.slice(0, 5);
    if (recentConversations.length === 0) {
      return "";
    }

    const context = recentConversations
      .map((c) => `- ${c.summary} (Topics: ${c.topics.join(", ")})`)
      .join("\n");

    return `\n\nRecent conversation context:\n${context}`;
  }, [state.conversations, state.preferences.persistentMemory]);

  return {
    conversations: state.conversations,
    preferences: state.preferences,
    isLoaded: state.isLoaded,
    saveConversation,
    updatePreferences,
    clearMemory,
    getContext,
  };
}
