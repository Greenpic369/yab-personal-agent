// Fallback for using MaterialIcons on Android and web.

import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { SymbolWeight, SymbolViewProps } from "expo-symbols";
import { ComponentProps } from "react";
import { OpaqueColorValue, type StyleProp, type TextStyle } from "react-native";

type IconMapping = Record<SymbolViewProps["name"], ComponentProps<typeof MaterialIcons>["name"]>;
type IconSymbolName = keyof typeof MAPPING;

/**
 * SF Symbols to Material Icons mappings for YAB app.
 */
const MAPPING = {
  // Tab bar icons
  "house.fill": "home",
  "bubble.left.and.bubble.right.fill": "chat",
  "checkmark.circle.fill": "check-circle",
  "calendar": "calendar-today",
  "link": "link",
  "gearshape.fill": "settings",
  
  // Chat icons
  "paperplane.fill": "send",
  "mic.fill": "mic",
  "plus.circle.fill": "add-circle",
  
  // Navigation icons
  "chevron.left.forwardslash.chevron.right": "code",
  "chevron.right": "chevron-right",
  "chevron.left": "chevron-left",
  "xmark": "close",
  
  // Action icons
  "plus": "add",
  "trash.fill": "delete",
  "pencil": "edit",
  "checkmark": "check",
  "bell.fill": "notifications",
  "person.fill": "person",
  "magnifyingglass": "search",
  
  // Status icons
  "circle.fill": "circle",
  "exclamationmark.triangle.fill": "warning",
  "info.circle.fill": "info",
  
  // Channel icons
  "message.fill": "message",
  "phone.fill": "phone",
  "envelope.fill": "email",
  
  // Misc
  "doc.text.fill": "description",
  "folder.fill": "folder",
  "clock.fill": "schedule",
  "star.fill": "star",
} as IconMapping;

/**
 * An icon component that uses native SF Symbols on iOS, and Material Icons on Android and web.
 */
export function IconSymbol({
  name,
  size = 24,
  color,
  style,
}: {
  name: IconSymbolName;
  size?: number;
  color: string | OpaqueColorValue;
  style?: StyleProp<TextStyle>;
  weight?: SymbolWeight;
}) {
  return <MaterialIcons color={color} size={size} name={MAPPING[name]} style={style} />;
}
