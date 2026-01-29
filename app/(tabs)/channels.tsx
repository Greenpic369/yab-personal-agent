import { useState, useCallback } from "react";
import {
  View,
  Text,
  FlatList,
  Pressable,
  StyleSheet,
  Switch,
  Modal,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";

import { ScreenContainer } from "@/components/screen-container";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useColors } from "@/hooks/use-colors";

interface Channel {
  id: string;
  name: string;
  icon: string;
  connected: boolean;
  unreadCount: number;
  lastMessage?: string;
  color: string;
}

const CHANNELS: Channel[] = [
  {
    id: "whatsapp",
    name: "WhatsApp",
    icon: "💬",
    connected: false,
    unreadCount: 0,
    color: "#25D366",
  },
  {
    id: "telegram",
    name: "Telegram",
    icon: "✈️",
    connected: false,
    unreadCount: 0,
    color: "#0088cc",
  },
  {
    id: "slack",
    name: "Slack",
    icon: "💼",
    connected: false,
    unreadCount: 0,
    color: "#4A154B",
  },
  {
    id: "discord",
    name: "Discord",
    icon: "🎮",
    connected: false,
    unreadCount: 0,
    color: "#5865F2",
  },
];

export default function ChannelsScreen() {
  const colors = useColors();
  const [channels, setChannels] = useState<Channel[]>(CHANNELS);
  const [selectedChannel, setSelectedChannel] = useState<Channel | null>(null);
  const [showConnectModal, setShowConnectModal] = useState(false);

  const handleConnect = useCallback((channel: Channel) => {
    setSelectedChannel(channel);
    setShowConnectModal(true);
  }, []);

  const toggleConnection = useCallback((channelId: string) => {
    setChannels((prev) =>
      prev.map((c) =>
        c.id === channelId ? { ...c, connected: !c.connected } : c
      )
    );
    setShowConnectModal(false);
    setSelectedChannel(null);
  }, []);

  const connectedCount = channels.filter((c) => c.connected).length;

  const renderChannel = useCallback(
    ({ item }: { item: Channel }) => (
      <Pressable
        onPress={() => handleConnect(item)}
        style={({ pressed }) => [
          styles.channelCard,
          { backgroundColor: colors.surface, borderColor: colors.border },
          pressed && { opacity: 0.7 },
        ]}
      >
        <View style={styles.channelLeft}>
          <View style={[styles.channelIconContainer, { backgroundColor: item.color + "20" }]}>
            <Text style={styles.channelIcon}>{item.icon}</Text>
          </View>
          <View style={styles.channelInfo}>
            <View style={styles.channelHeader}>
              <Text style={[styles.channelName, { color: colors.foreground }]}>{item.name}</Text>
              {item.unreadCount > 0 && (
                <View style={[styles.badge, { backgroundColor: colors.secondary }]}>
                  <Text style={styles.badgeText}>{item.unreadCount}</Text>
                </View>
              )}
            </View>
            {item.connected ? (
              item.lastMessage ? (
                <Text style={[styles.lastMessage, { color: colors.muted }]} numberOfLines={1}>
                  {item.lastMessage}
                </Text>
              ) : (
                <Text style={[styles.connectedText, { color: colors.success }]}>Connected</Text>
              )
            ) : (
              <Text style={[styles.disconnectedText, { color: colors.muted }]}>Tap to connect</Text>
            )}
          </View>
        </View>
        <View style={styles.channelRight}>
          <View
            style={[
              styles.statusDot,
              { backgroundColor: item.connected ? colors.success : colors.muted },
            ]}
          />
        </View>
      </Pressable>
    ),
    [colors, handleConnect]
  );

  return (
    <ScreenContainer edges={["top", "left", "right"]} containerClassName="bg-background">
      {/* Header */}
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>Channels</Text>
        <Text style={[styles.headerSubtitle, { color: colors.muted }]}>
          {connectedCount} of {channels.length} connected
        </Text>
      </View>

      {/* Info Banner */}
      <View style={[styles.infoBanner, { backgroundColor: colors.primary + "15" }]}>
        <IconSymbol name="info.circle.fill" size={20} color={colors.primary} />
        <Text style={[styles.infoBannerText, { color: colors.foreground }]}>
          Connect your messaging apps to manage all conversations from YAB
        </Text>
      </View>

      {/* Channel List */}
      <FlatList
        data={channels}
        renderItem={renderChannel}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
      />

      {/* Connect Modal */}
      <Modal visible={showConnectModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.background }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.foreground }]}>
                {selectedChannel?.connected ? "Disconnect" : "Connect"} {selectedChannel?.name}
              </Text>
              <Pressable onPress={() => setShowConnectModal(false)}>
                <IconSymbol name="xmark" size={24} color={colors.muted} />
              </Pressable>
            </View>

            <View style={styles.modalBody}>
              <View
                style={[
                  styles.modalIconContainer,
                  { backgroundColor: (selectedChannel?.color || colors.primary) + "20" },
                ]}
              >
                <Text style={styles.modalIcon}>{selectedChannel?.icon}</Text>
              </View>

              {selectedChannel?.connected ? (
                <Text style={[styles.modalDescription, { color: colors.muted }]}>
                  Disconnecting will stop syncing messages from {selectedChannel?.name}. You can
                  reconnect at any time.
                </Text>
              ) : (
                <Text style={[styles.modalDescription, { color: colors.muted }]}>
                  Connect your {selectedChannel?.name} account to receive and send messages directly
                  from YAB. Your conversations will be synced securely.
                </Text>
              )}
            </View>

            <View style={styles.modalActions}>
              <Pressable
                onPress={() => setShowConnectModal(false)}
                style={[styles.modalButton, styles.modalButtonSecondary, { borderColor: colors.border }]}
              >
                <Text style={[styles.modalButtonText, { color: colors.foreground }]}>Cancel</Text>
              </Pressable>
              <Pressable
                onPress={() => selectedChannel && toggleConnection(selectedChannel.id)}
                style={[
                  styles.modalButton,
                  styles.modalButtonPrimary,
                  {
                    backgroundColor: selectedChannel?.connected ? colors.error : colors.primary,
                  },
                ]}
              >
                <Text style={[styles.modalButtonText, { color: "#FFFFFF" }]}>
                  {selectedChannel?.connected ? "Disconnect" : "Connect"}
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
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
  headerSubtitle: {
    fontSize: 14,
    marginTop: 2,
  },
  infoBanner: {
    flexDirection: "row",
    alignItems: "center",
    margin: 16,
    padding: 12,
    borderRadius: 12,
    gap: 10,
  },
  infoBannerText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
  },
  listContent: {
    padding: 16,
    paddingTop: 0,
    gap: 12,
  },
  channelCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
  },
  channelLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    gap: 12,
  },
  channelIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  channelIcon: {
    fontSize: 24,
  },
  channelInfo: {
    flex: 1,
  },
  channelHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  channelName: {
    fontSize: 16,
    fontWeight: "600",
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  badgeText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "600",
  },
  lastMessage: {
    fontSize: 14,
    marginTop: 2,
  },
  connectedText: {
    fontSize: 14,
    marginTop: 2,
  },
  disconnectedText: {
    fontSize: 14,
    marginTop: 2,
  },
  channelRight: {
    paddingLeft: 12,
  },
  statusDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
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
  modalBody: {
    alignItems: "center",
    paddingVertical: 20,
  },
  modalIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
  },
  modalIcon: {
    fontSize: 40,
  },
  modalDescription: {
    fontSize: 15,
    textAlign: "center",
    lineHeight: 22,
    paddingHorizontal: 20,
  },
  modalActions: {
    flexDirection: "row",
    gap: 12,
    marginTop: 20,
  },
  modalButton: {
    flex: 1,
    borderRadius: 12,
    padding: 16,
    alignItems: "center",
  },
  modalButtonPrimary: {},
  modalButtonSecondary: {
    borderWidth: 1,
  },
  modalButtonText: {
    fontSize: 16,
    fontWeight: "600",
  },
});
