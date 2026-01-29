import { View, Text, StyleSheet } from "react-native";
import { useColors } from "@/hooks/use-colors";

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
  card?: {
    type: "calendar" | "task" | "reminder" | "link";
    title: string;
    subtitle?: string;
    actions?: { label: string; action: string }[];
  };
}

interface ChatBubbleProps {
  message: ChatMessage;
  onCardAction?: (action: string) => void;
}

export function ChatBubble({ message, onCardAction }: ChatBubbleProps) {
  const colors = useColors();
  const isUser = message.role === "user";

  return (
    <View style={[styles.container, isUser ? styles.userContainer : styles.assistantContainer]}>
      <View
        style={[
          styles.bubble,
          isUser
            ? { backgroundColor: colors.primary }
            : { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
        ]}
      >
        <Text style={[styles.messageText, { color: isUser ? "#FFFFFF" : colors.foreground }]}>
          {message.content}
        </Text>
        <Text style={[styles.timestamp, { color: isUser ? "rgba(255,255,255,0.7)" : colors.muted }]}>
          {formatTime(message.timestamp)}
        </Text>
      </View>

      {message.card && (
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.cardHeader}>
            <Text style={[styles.cardIcon, { color: colors.primary }]}>
              {getCardIcon(message.card.type)}
            </Text>
            <View style={styles.cardTitleContainer}>
              <Text style={[styles.cardTitle, { color: colors.foreground }]}>{message.card.title}</Text>
              {message.card.subtitle && (
                <Text style={[styles.cardSubtitle, { color: colors.muted }]}>{message.card.subtitle}</Text>
              )}
            </View>
          </View>
          {message.card.actions && message.card.actions.length > 0 && (
            <View style={styles.cardActions}>
              {message.card.actions.map((action, index) => (
                <Text
                  key={index}
                  style={[styles.cardActionButton, { color: colors.primary }]}
                  onPress={() => onCardAction?.(action.action)}
                >
                  {action.label}
                </Text>
              ))}
            </View>
          )}
        </View>
      )}
    </View>
  );
}

function formatTime(date: Date): string {
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function getCardIcon(type: string): string {
  switch (type) {
    case "calendar":
      return "📅";
    case "task":
      return "✅";
    case "reminder":
      return "🔔";
    case "link":
      return "🔗";
    default:
      return "📋";
  }
}

const styles = StyleSheet.create({
  container: {
    marginVertical: 4,
    maxWidth: "85%",
  },
  userContainer: {
    alignSelf: "flex-end",
    alignItems: "flex-end",
  },
  assistantContainer: {
    alignSelf: "flex-start",
    alignItems: "flex-start",
  },
  bubble: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 18,
    maxWidth: "100%",
  },
  messageText: {
    fontSize: 16,
    lineHeight: 22,
  },
  timestamp: {
    fontSize: 11,
    marginTop: 4,
  },
  card: {
    marginTop: 8,
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
    width: "100%",
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
  },
  cardIcon: {
    fontSize: 20,
    marginRight: 10,
  },
  cardTitleContainer: {
    flex: 1,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: "600",
  },
  cardSubtitle: {
    fontSize: 13,
    marginTop: 2,
  },
  cardActions: {
    flexDirection: "row",
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "rgba(0,0,0,0.1)",
    gap: 16,
  },
  cardActionButton: {
    fontSize: 14,
    fontWeight: "600",
  },
});
