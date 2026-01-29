# YAB - Mobile App Interface Design

This document outlines the complete interface design for YAB (Your Personal AI Agent), a productivity assistant and communication hub mobile app. All designs assume **mobile portrait orientation (9:16)** and **one-handed usage** following Apple Human Interface Guidelines.

## Brand Identity

### Color Palette (Mexican Flag Theme)
| Token | Light Mode | Dark Mode | Usage |
|-------|------------|-----------|-------|
| Primary (Green) | #006847 | #00A86B | Main accent, active states, success |
| Secondary (Red) | #CE1126 | #FF4D5A | Highlights, alerts, notifications |
| Background | #FFFFFF | #151718 | Screen backgrounds |
| Surface | #F8F9FA | #1E2022 | Cards, elevated surfaces |
| Foreground | #11181C | #ECEDEE | Primary text |
| Muted | #687076 | #9BA1A6 | Secondary text |
| Border | #E5E7EB | #334155 | Dividers, borders |

### Typography
- **Headlines**: SF Pro Display Bold (iOS) / Roboto Bold (Android)
- **Body**: SF Pro Text Regular / Roboto Regular
- **Captions**: SF Pro Text Light / Roboto Light

## Screen List

### Tab Bar Navigation (5 tabs)
1. **Chat** - Main AI conversation interface
2. **Tasks** - Todo lists and task management
3. **Calendar** - Schedule and events
4. **Channels** - Communication hub (WhatsApp, Telegram, Slack, Discord)
5. **Settings** - User preferences and configuration

## Screen Designs

### 1. Chat Screen (Home Tab)
**Primary Content:**
- Header with "YAB" title and status indicator
- Scrollable message list (hybrid bubbles + cards)
- Floating action button for quick actions
- Input bar with text field, voice button, send button

**Message Types:**
- User messages: Right-aligned green bubbles
- Agent messages: Left-aligned white/surface bubbles
- Rich cards: Expandable cards for calendar events, tasks, links
- Action cards: Buttons for quick responses

**Layout:**
```
┌─────────────────────────────┐
│  YAB              ● Online  │
├─────────────────────────────┤
│                             │
│  ┌─────────────────────┐    │
│  │ Agent message       │    │
│  │ with expandable     │    │
│  │ card content        │    │
│  └─────────────────────┘    │
│                             │
│         ┌──────────────┐    │
│         │ User message │    │
│         └──────────────┘    │
│                             │
│  ┌─────────────────────┐    │
│  │ 📅 Calendar Card    │    │
│  │ Meeting at 3pm      │    │
│  │ [View] [Reschedule] │    │
│  └─────────────────────┘    │
│                             │
├─────────────────────────────┤
│ [🎤] Type a message... [➤]  │
└─────────────────────────────┘
```

### 2. Tasks Screen
**Primary Content:**
- Header with "Tasks" title and add button
- Filter tabs: All | Today | Upcoming | Completed
- Task list with checkboxes and swipe actions
- Quick add floating button

**Task Item:**
- Checkbox (green when complete)
- Task title and optional description
- Due date badge (red if overdue)
- Priority indicator (colored dot)

**Layout:**
```
┌─────────────────────────────┐
│  Tasks                  [+] │
├─────────────────────────────┤
│ [All] [Today] [Upcoming]    │
├─────────────────────────────┤
│ ○ Buy groceries        📅   │
│   Due tomorrow              │
├─────────────────────────────┤
│ ● Send report          🔴   │
│   Completed                 │
├─────────────────────────────┤
│ ○ Call dentist         📅   │
│   Due in 3 days             │
└─────────────────────────────┘
```

### 3. Calendar Screen
**Primary Content:**
- Month/week view toggle
- Date grid with event indicators
- Daily agenda list below calendar
- Add event floating button

**Event Card:**
- Time slot with colored bar
- Event title and location
- Attendees avatars (if applicable)

### 4. Channels Screen
**Primary Content:**
- Header with "Channels" title
- Connected channels list with status
- Unified inbox toggle
- Recent messages preview

**Channel Card:**
- Platform icon (WhatsApp, Telegram, etc.)
- Connection status (green dot = connected)
- Unread message count badge
- Last message preview

**Layout:**
```
┌─────────────────────────────┐
│  Channels                   │
├─────────────────────────────┤
│ ┌─────────────────────────┐ │
│ │ 💬 WhatsApp      ● (3)  │ │
│ │ John: Hey, are you...   │ │
│ └─────────────────────────┘ │
│ ┌─────────────────────────┐ │
│ │ ✈️ Telegram      ● (1)  │ │
│ │ Group: Meeting notes... │ │
│ └─────────────────────────┘ │
│ ┌─────────────────────────┐ │
│ │ 💼 Slack         ○      │ │
│ │ Tap to connect          │ │
│ └─────────────────────────┘ │
│ ┌─────────────────────────┐ │
│ │ 🎮 Discord       ○      │ │
│ │ Tap to connect          │ │
│ └─────────────────────────┘ │
└─────────────────────────────┘
```

### 5. Settings Screen
**Primary Content:**
- User profile section
- Account settings
- Notification preferences
- Memory & privacy controls
- Channel connections
- Theme settings
- About & help

**Sections:**
```
┌─────────────────────────────┐
│  Settings                   │
├─────────────────────────────┤
│ ┌─────────────────────────┐ │
│ │ 👤 Profile              │ │
│ │ user@email.com          │ │
│ └─────────────────────────┘ │
├─────────────────────────────┤
│ 🔔 Notifications        >   │
│ 🧠 Memory & Privacy     >   │
│ 📱 Connected Channels   >   │
│ 🎨 Appearance           >   │
├─────────────────────────────┤
│ ❓ Help & Support       >   │
│ ℹ️ About YAB            >   │
│ 🚪 Sign Out                 │
└─────────────────────────────┘
```

## Key User Flows

### Flow 1: Chat with Agent
1. User opens app → Chat screen (home)
2. User types message or taps voice button
3. Message appears in green bubble (right)
4. Typing indicator shows agent processing
5. Agent response appears in white bubble (left)
6. If response contains actionable content → expandable card appears
7. User can tap card actions (e.g., "Add to Calendar")

### Flow 2: Create Task via Chat
1. User says "Remind me to call mom tomorrow"
2. Agent confirms with task card
3. Card shows: Task title, due date, [Confirm] [Edit] buttons
4. User taps Confirm → task added to Tasks screen
5. Agent confirms "Task added!"

### Flow 3: Connect Channel
1. User navigates to Channels tab
2. Taps disconnected channel (e.g., Slack)
3. Modal appears with connection instructions
4. User authenticates via OAuth
5. Channel status updates to connected (green dot)
6. Messages start syncing to unified inbox

### Flow 4: View Calendar Event
1. Agent mentions upcoming meeting in chat
2. Calendar card appears with event details
3. User taps [View] → navigates to Calendar tab
4. Event detail modal opens
5. User can [Edit] or [Delete] event

## Component Specifications

### Message Bubble
- Max width: 80% of screen
- Border radius: 16px
- Padding: 12px 16px
- User bubble: Primary green background, white text
- Agent bubble: Surface background, foreground text

### Expandable Card
- Full width with 16px horizontal margin
- Border radius: 12px
- Surface background with subtle border
- Header: Icon + Title + Expand chevron
- Body: Content area (hidden when collapsed)
- Footer: Action buttons (primary green, secondary outline)

### Input Bar
- Fixed at bottom above tab bar
- Height: 56px
- Voice button (left): 40px circle
- Text input: Flexible width, 40px height
- Send button (right): 40px circle, primary green

### Tab Bar
- Height: 56px + safe area
- 5 equal-width tabs
- Active: Primary green icon + label
- Inactive: Muted icon + label

## Accessibility Considerations
- Minimum touch target: 44x44 points
- Color contrast ratio: 4.5:1 minimum
- Support for Dynamic Type
- VoiceOver/TalkBack labels on all interactive elements
- Reduce motion option respected
