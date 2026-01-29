/** @type {const} */
const themeColors = {
  // Mexican Flag Colors
  primary: { light: '#006847', dark: '#00A86B' },      // Green
  secondary: { light: '#CE1126', dark: '#FF4D5A' },    // Red
  accent: { light: '#FFFFFF', dark: '#FFFFFF' },       // White
  
  // Base colors
  background: { light: '#FFFFFF', dark: '#151718' },
  surface: { light: '#F8F9FA', dark: '#1E2022' },
  foreground: { light: '#11181C', dark: '#ECEDEE' },
  muted: { light: '#687076', dark: '#9BA1A6' },
  border: { light: '#E5E7EB', dark: '#334155' },
  
  // Status colors
  success: { light: '#006847', dark: '#00A86B' },      // Use green for success
  warning: { light: '#F59E0B', dark: '#FBBF24' },
  error: { light: '#CE1126', dark: '#FF4D5A' },        // Use red for error
  
  // Chat specific
  userBubble: { light: '#006847', dark: '#00A86B' },   // Green for user messages
  agentBubble: { light: '#F8F9FA', dark: '#1E2022' },  // Surface for agent messages
};

module.exports = { themeColors };
