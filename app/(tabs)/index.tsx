import { useState, useRef, useCallback } from "react";
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ScreenContainer } from "@/components/screen-container";
import { ChatBubble, ChatMessage } from "@/components/chat/chat-bubble";
import { ChatInput } from "@/components/chat/chat-input";
import { TypingIndicator } from "@/components/chat/typing-indicator";
import { useColors } from "@/hooks/use-colors";
import { trpc } from "@/lib/trpc";

// Maximum messages to keep in memory to prevent memory leaks
const MAX_MESSAGES = 100;
// Number of messages to include in conversation history sent to API
const HISTORY_LIMIT = 10;

const welcomeMessage: ChatMessage = {
  id: "welcome",
  role: "assistant",
  content:
    "Hello! I'm YAB, your personal AI assistant. I can help you manage your calendar, tasks, emails, and more. How can I assist you today?",
  timestamp: new Date(),
};

export default function ChatScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const flatListRef = useRef<FlatList>(null);

  const [messages, setMessages] = useState<ChatMessage[]>([welcomeMessage]);
  const [isTyping, setIsTyping] = useState(false);

  const chatMutation = trpc.chat.send.useMutation();

  const handleSend = useCallback(
    async (text: string) => {
      // Validate input
      const trimmedText = text.trim();
      if (!trimmedText || isTyping) return;

      const userMessage: ChatMessage = {
        id: Date.now().toString(),
        role: "user",
        content: trimmedText,
        timestamp: new Date(),
      };

      // Add user message with memory limit
      setMessages((prev) => {
        const updated = [...prev, userMessage];
        // Trim old messages if exceeding limit (keep welcome message)
        if (updated.length > MAX_MESSAGES) {
          return [welcomeMessage, ...updated.slice(-(MAX_MESSAGES - 1))];
        }
        return updated;
      });

      setIsTyping(true);

      // Scroll to bottom after adding user message
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 100);

      try {
        // Build conversation history for context (excluding welcome message)
        const conversationHistory = messages
          .filter((m) => m.id !== "welcome")
          .slice(-HISTORY_LIMIT)
          .map((m) => ({
            role: m.role as "user" | "assistant",
            content: m.content,
          }));

        const result = await chatMutation.mutateAsync({
          message: trimmedText,
          conversationHistory,
        });

        const assistantMessage: ChatMessage = {
          id: (Date.now() + 1).toString(),
          role: "assistant",
          content: result.message,
          timestamp: new Date(),
          card: result.card ?? undefined,
        };

        setMessages((prev) => {
          const updated = [...prev, assistantMessage];
          // Trim old messages if exceeding limit
          if (updated.length > MAX_MESSAGES) {
            return [welcomeMessage, ...updated.slice(-(MAX_MESSAGES - 1))];
          }
          return updated;
        });

        // Scroll to bottom after receiving response
        setTimeout(() => {
          flatListRef.current?.scrollToEnd({ animated: true });
        }, 100);
      } catch (error) {
        console.error("Chat error:", error);

        const errorMessage: ChatMessage = {
          id: (Date.now() + 1).toString(),
          role: "assistant",
          content: "I apologize, but I encountered an error. Please try again.",
          timestamp: new Date(),
        };

        setMessages((prev) => [...prev, errorMessage]);
      } finally {
        setIsTyping(false);
      }
    },
    [messages, isTyping, chatMutation]
  );

  const handleCardAction = useCallback((action: string) => {
    // TODO: Implement card actions (open calendar, create task, etc.)
    console.log("Card action:", action);
  }, []);

  const handleVoice = useCallback(() => {
    // TODO: Implement voice input
    console.log("Voice input requested");
  }, []);

  const renderMessage = useCallback(
    ({ item }: { item: ChatMessage }) => (
      <ChatBubble message={item} onCardAction={handleCardAction} />
    ),
    [handleCardAction]
  );

  const keyExtractor = useCallback((item: ChatMessage) => item.id, []);

  return (
    <ScreenContainer edges={["top", "left", "right"]} containerClassName="bg-background">
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 20}
      >
        {/* Header */}
        <View style={[styles.header, { borderBottomColor: colors.border }]}>
          <View style={styles.headerContent}>
            <Text style={[styles.headerTitle, { color: colors.foreground }]}>YAB</Text>
            <View style={styles.statusContainer}>
              <View style={[styles.statusDot, { backgroundColor: colors.success }]} />
              <Text style={[styles.statusText, { color: colors.muted }]}>Online</Text>
            </View>
          </View>
        </View>

        {/* Messages */}
        <FlatList
          ref={flatListRef}
          data={messages}
          renderItem={renderMessage}
          keyExtractor={keyExtractor}
          contentContainerStyle={[
            styles.messageList,
            { paddingBottom: insets.bottom > 0 ? 8 : 16 },
          ]}
          showsVerticalScrollIndicator={false}
          keyboardDismissMode="on-drag"
          keyboardShouldPersistTaps="handled"
          onContentSizeChange={() => {
            // Auto-scroll to bottom when content changes
            flatListRef.current?.scrollToEnd({ animated: false });
          }}
          // Performance optimizations
          removeClippedSubviews={Platform.OS === "android"}
          maxToRenderPerBatch={10}
          windowSize={10}
          initialNumToRender={15}
          ListFooterComponent={isTyping ? <TypingIndicator /> : null}
        />

        {/* Input */}
        <ChatInput
          onSend={handleSend}
          onVoice={handleVoice}
          disabled={isTyping}
          placeholder="Message YAB..."
        />
      </KeyboardAvoidingView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 0.5,
  },
  headerContent: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: "700",
  },
  statusContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statusText: {
    fontSize: 14,
  },
  messageList: {
    paddingHorizontal: 16,
    paddingTop: 16,
    flexGrow: 1,
  },
});
