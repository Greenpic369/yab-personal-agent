import { useEffect, useState } from "react";
import { View, Text, StyleSheet, Pressable } from "react-native";
import { Stack } from "expo-router";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  SafeAreaProvider,
  SafeAreaFrameContext,
  SafeAreaInsetsContext,
  initialWindowMetrics,
} from "react-native-safe-area-context";
import { Platform } from "react-native";

import { ThemeProvider } from "@/lib/theme-provider";
import { trpc, createTRPCClient } from "@/lib/trpc";

// Initialize Manus runtime for cookie injection
import { initManusRuntime } from "@/shared/_core/manus-runtime";

// Error Boundary Component
interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

interface ErrorBoundaryProps {
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error("[ErrorBoundary] Caught error:", error, errorInfo);
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <View style={errorStyles.container}>
          <Text style={errorStyles.title}>Something went wrong</Text>
          <Text style={errorStyles.message}>
            {this.state.error?.message || "An unexpected error occurred"}
          </Text>
          <Pressable style={errorStyles.button} onPress={this.handleReset}>
            <Text style={errorStyles.buttonText}>Try Again</Text>
          </Pressable>
        </View>
      );
    }

    return this.props.children;
  }
}

// Need React import for class component
import React from "react";

const errorStyles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
    backgroundColor: "#FFFFFF",
  },
  title: {
    fontSize: 20,
    fontWeight: "600",
    color: "#1A1A1A",
    marginBottom: 8,
  },
  message: {
    fontSize: 14,
    color: "#666666",
    textAlign: "center",
    marginBottom: 24,
    maxWidth: 300,
  },
  button: {
    backgroundColor: "#006847",
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  buttonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "500",
  },
});

// Create clients once
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Disable automatic refetching on window focus for mobile
      refetchOnWindowFocus: false,
      // Retry once on failure
      retry: 1,
      // Stale time of 30 seconds
      staleTime: 30 * 1000,
    },
  },
});

const trpcClient = createTRPCClient();

export default function RootLayout() {
  // Safe area handling for web
  const [insets, setInsets] = useState(initialWindowMetrics?.insets ?? {
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  });

  const [frame, setFrame] = useState(initialWindowMetrics?.frame ?? {
    x: 0,
    y: 0,
    width: 0,
    height: 0,
  });

  useEffect(() => {
    // Initialize Manus runtime for cookie injection from parent container
    initManusRuntime();
  }, []);

  useEffect(() => {
    // Web-specific safe area handling
    if (Platform.OS === "web") {
      const updateSafeArea = () => {
        // Ensure minimum 8px padding for top and bottom on mobile web
        const computedInsets = {
          top: Math.max(8, insets.top),
          right: insets.right,
          bottom: Math.max(8, insets.bottom),
          left: insets.left,
        };
        setInsets(computedInsets);

        setFrame({
          x: 0,
          y: 0,
          width: window.innerWidth,
          height: window.innerHeight,
        });
      };

      updateSafeArea();
      window.addEventListener("resize", updateSafeArea);

      return () => {
        window.removeEventListener("resize", updateSafeArea);
      };
    }
  }, []);

  const content = (
    <ErrorBoundary>
      <ThemeProvider>
        <trpc.Provider client={trpcClient} queryClient={queryClient}>
          <QueryClientProvider client={queryClient}>
            <Stack
              screenOptions={{
                headerShown: false,
              }}
            >
              <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
              <Stack.Screen name="oauth/callback" options={{ headerShown: false }} />
            </Stack>
          </QueryClientProvider>
        </trpc.Provider>
      </ThemeProvider>
    </ErrorBoundary>
  );

  // Wrap with appropriate SafeAreaProvider based on platform
  if (Platform.OS === "web") {
    return (
      <SafeAreaFrameContext.Provider value={frame}>
        <SafeAreaInsetsContext.Provider value={insets}>
          {content}
        </SafeAreaInsetsContext.Provider>
      </SafeAreaFrameContext.Provider>
    );
  }

  return (
    <SafeAreaProvider initialMetrics={initialWindowMetrics}>
      {content}
    </SafeAreaProvider>
  );
}
