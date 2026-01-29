import { useState, useCallback } from "react";
import {
  View,
  Text,
  ScrollView,
  Pressable,
  StyleSheet,
  Switch,
  Alert,
  Platform,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Haptics from "expo-haptics";

import { ScreenContainer } from "@/components/screen-container";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useColors } from "@/hooks/use-colors";
import { useAuth } from "@/hooks/use-auth";

interface SettingItem {
  id: string;
  icon: string;
  title: string;
  subtitle?: string;
  type: "link" | "toggle" | "action";
  value?: boolean;
  onPress?: () => void;
  onToggle?: (value: boolean) => void;
  danger?: boolean;
}

export default function SettingsScreen() {
  const colors = useColors();
  const { user, isAuthenticated, logout } = useAuth();
  const [proactiveNotifications, setProactiveNotifications] = useState(true);
  const [persistentMemory, setPersistentMemory] = useState(true);
  const [voiceEnabled, setVoiceEnabled] = useState(false);

  const handleToggle = useCallback((setter: (v: boolean) => void) => {
    return (value: boolean) => {
      if (Platform.OS !== "web") {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
      setter(value);
    };
  }, []);

  const handleLogout = useCallback(() => {
    Alert.alert(
      "Sign Out",
      "Are you sure you want to sign out?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Sign Out",
          style: "destructive",
          onPress: () => logout(),
        },
      ]
    );
  }, [logout]);

  const handleClearMemory = useCallback(() => {
    Alert.alert(
      "Clear Memory",
      "This will delete all conversation history and learned preferences. This action cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Clear",
          style: "destructive",
          onPress: async () => {
            try {
              await AsyncStorage.clear();
              if (Platform.OS !== "web") {
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              }
              Alert.alert("Memory Cleared", "All data has been deleted.");
            } catch (error) {
              Alert.alert("Error", "Failed to clear memory.");
            }
          },
        },
      ]
    );
  }, []);

  const sections: { title: string; items: SettingItem[] }[] = [
    {
      title: "Notifications",
      items: [
        {
          id: "proactive",
          icon: "🔔",
          title: "Proactive Notifications",
          subtitle: "Allow YAB to message you first with reminders and updates",
          type: "toggle",
          value: proactiveNotifications,
          onToggle: handleToggle(setProactiveNotifications),
        },
      ],
    },
    {
      title: "Memory & Privacy",
      items: [
        {
          id: "memory",
          icon: "🧠",
          title: "Persistent Memory",
          subtitle: "Remember conversations and learn your preferences",
          type: "toggle",
          value: persistentMemory,
          onToggle: handleToggle(setPersistentMemory),
        },
        {
          id: "clear",
          icon: "🗑️",
          title: "Clear Memory",
          subtitle: "Delete all conversation history and preferences",
          type: "action",
          onPress: handleClearMemory,
          danger: true,
        },
      ],
    },
    {
      title: "Voice",
      items: [
        {
          id: "voice",
          icon: "🎤",
          title: "Voice Input",
          subtitle: "Enable voice commands and dictation",
          type: "toggle",
          value: voiceEnabled,
          onToggle: handleToggle(setVoiceEnabled),
        },
      ],
    },
    {
      title: "About",
      items: [
        {
          id: "help",
          icon: "❓",
          title: "Help & Support",
          type: "link",
          onPress: () => {},
        },
        {
          id: "about",
          icon: "ℹ️",
          title: "About YAB",
          subtitle: "Version 1.0.0",
          type: "link",
          onPress: () => {},
        },
      ],
    },
  ];

  const renderSettingItem = (item: SettingItem) => (
    <Pressable
      key={item.id}
      onPress={item.type !== "toggle" ? item.onPress : undefined}
      style={({ pressed }) => [
        styles.settingItem,
        { backgroundColor: colors.surface, borderColor: colors.border },
        pressed && item.type !== "toggle" && { opacity: 0.7 },
      ]}
    >
      <View style={styles.settingLeft}>
        <Text style={styles.settingIcon}>{item.icon}</Text>
        <View style={styles.settingInfo}>
          <Text
            style={[
              styles.settingTitle,
              { color: item.danger ? colors.error : colors.foreground },
            ]}
          >
            {item.title}
          </Text>
          {item.subtitle && (
            <Text style={[styles.settingSubtitle, { color: colors.muted }]}>
              {item.subtitle}
            </Text>
          )}
        </View>
      </View>
      <View style={styles.settingRight}>
        {item.type === "toggle" && (
          <Switch
            value={item.value}
            onValueChange={item.onToggle}
            trackColor={{ false: colors.border, true: colors.primary }}
            thumbColor="#FFFFFF"
          />
        )}
        {item.type === "link" && (
          <IconSymbol name="chevron.right" size={20} color={colors.muted} />
        )}
      </View>
    </Pressable>
  );

  return (
    <ScreenContainer edges={["top", "left", "right"]} containerClassName="bg-background">
      {/* Header */}
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>Settings</Text>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        {/* Profile Section */}
        <Pressable
          style={[styles.profileCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
        >
          <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
            <Text style={styles.avatarText}>
              {isAuthenticated && user?.name ? user.name.charAt(0).toUpperCase() : "Y"}
            </Text>
          </View>
          <View style={styles.profileInfo}>
            <Text style={[styles.profileName, { color: colors.foreground }]}>
              {isAuthenticated && user?.name ? user.name : "YAB User"}
            </Text>
            <Text style={[styles.profileEmail, { color: colors.muted }]}>
              {isAuthenticated && user?.email ? user.email : "Tap to sign in"}
            </Text>
          </View>
          <IconSymbol name="chevron.right" size={20} color={colors.muted} />
        </Pressable>

        {/* Settings Sections */}
        {sections.map((section) => (
          <View key={section.title} style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.muted }]}>{section.title}</Text>
            <View style={styles.sectionItems}>{section.items.map(renderSettingItem)}</View>
          </View>
        ))}

        {/* Sign Out Button */}
        {isAuthenticated && (
          <Pressable
            onPress={handleLogout}
            style={({ pressed }) => [
              styles.signOutButton,
              { borderColor: colors.error },
              pressed && { opacity: 0.7 },
            ]}
          >
            <Text style={[styles.signOutText, { color: colors.error }]}>Sign Out</Text>
          </Pressable>
        )}

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={[styles.footerText, { color: colors.muted }]}>
            YAB - Your Personal AI Agent
          </Text>
          <Text style={[styles.footerText, { color: colors.muted }]}>
            Made with 🇲🇽 colors
          </Text>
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
  content: {
    padding: 16,
  },
  profileCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 24,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: "center",
    alignItems: "center",
  },
  avatarText: {
    color: "#FFFFFF",
    fontSize: 24,
    fontWeight: "600",
  },
  profileInfo: {
    flex: 1,
    marginLeft: 14,
  },
  profileName: {
    fontSize: 18,
    fontWeight: "600",
  },
  profileEmail: {
    fontSize: 14,
    marginTop: 2,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: "600",
    textTransform: "uppercase",
    marginBottom: 8,
    marginLeft: 4,
  },
  sectionItems: {
    gap: 8,
  },
  settingItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
  },
  settingLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    gap: 12,
  },
  settingIcon: {
    fontSize: 20,
  },
  settingInfo: {
    flex: 1,
  },
  settingTitle: {
    fontSize: 16,
    fontWeight: "500",
  },
  settingSubtitle: {
    fontSize: 13,
    marginTop: 2,
    lineHeight: 18,
  },
  settingRight: {
    marginLeft: 12,
  },
  signOutButton: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
    alignItems: "center",
    marginTop: 8,
  },
  signOutText: {
    fontSize: 16,
    fontWeight: "600",
  },
  footer: {
    alignItems: "center",
    paddingVertical: 32,
    gap: 4,
  },
  footerText: {
    fontSize: 13,
  },
});
