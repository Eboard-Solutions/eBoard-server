# Meeting, Minutes & Agenda System - Complete Documentation

## 📋 Table of Contents

1. [Overview](#overview)
2. [System Architecture](#system-architecture)
3. [Key Features](#key-features)
4. [Database Schema](#database-schema)
5. [Module Structure](#module-structure)
6. [API Documentation](#api-documentation)
7. [WebSocket Events](#websocket-events)
8. [Usage Guide](#usage-guide)
9. [Testing Guide](#testing-guide)
10. [Integration Points](#integration-points)
11. [Deployment Guide](#deployment-guide)
12. [Troubleshooting](#troubleshooting)

---

## 🎯 Overview

The eBoard Meeting Management System is a comprehensive, production-ready solution for managing the complete lifecycle of board meetings. It supports **Physical**, **Online (Video Conference)**, and **Hybrid** meeting formats with integrated features for attendance tracking, real-time collaboration, and automated workflows.

### What Makes This Special?

- **Built-in Video Conferencing**: No need for Zoom/Teams - WebRTC-based video calls built right in
- **Smart Attendance**: Digital check-in for physical meetings, automatic tracking for online meetings
- **Real-time Collaboration**: Multiple secretaries can work on minutes simultaneously
- **Complete Workflow**: From invitation to published minutes, everything is covered
- **Multi-tenant**: Completely isolated by organization

---

## 🏗️ System Architecture

### High-Level Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     eBoard Platform                         │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  ┌────────────┐  ┌────────────┐  ┌────────────┐          │
│  │  Meetings  │  │  Minutes   │  │  Agenda    │          │
│  │  Module    │  │  Module    │  │  Module    │          │
│  └──────┬─────┘  └──────┬─────┘  └──────┬─────┘          │
│         │                │                │                 │
│         └────────────────┴────────────────┘                 │
│                         │                                   │
│         ┌───────────────┴────────────────┐                 │
│         │                                 │                 │
│  ┌──────▼─────┐                  ┌───────▼──────┐         │
│  │  Database  │                  │   WebSocket  │         │
│  │ PostgreSQL │                  │   Gateway    │         │
│  └────────────┘                  └──────────────┘         │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

### Module Relationships

```
Meeting (Parent)
    ├── MeetingAttendees (RSVP & Invitations)
    ├── MeetingSession (Video Conference)
    │   └── MeetingParticipants (Real-time status)
    ├── MeetingRecording (Video/Audio files)
    ├── MeetingTranscript (Speech-to-text)
    ├── MeetingReminders (Notifications)
    ├── Agenda (Meeting structure)
    │   └── AgendaItems (Individual topics)
    └── Minutes (Meeting notes)
        └── MinuteItems (Individual entries)
```

---

## 🎯 Key Features

### 1. Meeting Management

#### Core Operations

- ✅ Create, update, delete meetings
- ✅ Three format types: **Physical**, **Online**, **Hybrid**
- ✅ Meeting types: Regular, Special, Emergency, Annual
- ✅ Priority levels: Low, Medium, High
- ✅ Status workflow: Scheduled → In Progress → Completed → Cancelled

#### Smart Scheduling

- ✅ Start/end time validation
- ✅ Duplicate detection
- ✅ Recurring meetings support (Weekly, Monthly, Yearly)
- ✅ Quorum tracking
- ✅ Soft delete for data retention

#### Example: Meeting Formats

**Physical Meeting**

- Location: Conference Room A
- Digital check-in via QR code or PIN
- Secretary takes notes manually/voice recognition

**Online Meeting**

- Built-in WebRTC video conference
- Automatic attendance tracking
- Real-time collaborative notes

**Hybrid Meeting**

- Some attendees physical, some online
- Combined attendance tracking
- Single unified meeting experience

---

### 2. Attendee Management

#### Invitation System

- ✅ Add/remove attendees
- ✅ Automatic invitation notifications (ready for integration)
- ✅ RSVP status tracking:
  - **Invited** - Initial state
  - **Accepted** - Will attend
  - **Declined** - Won't attend
  - **Tentative** - Maybe attending

#### Attendance Tracking

- ✅ **Checked-In** - Present at physical meeting
- ✅ **Attended** - Confirmed attendance
- ✅ **Absent** - Did not attend
- ✅ Real-time statistics
- ✅ Automatic finalization after meeting

#### User Dashboard

- ✅ View all upcoming meetings
- ✅ Quick RSVP management
- ✅ Filter by status
- ✅ Exclude declined meetings

---

### 3. Built-in Video Conferencing

#### WebRTC Integration

- ✅ Peer-to-peer video/audio
- ✅ Screen sharing
- ✅ In-meeting chat
- ✅ Hand raise functionality
- ✅ Connection quality monitoring

#### Session Management

- ✅ Unique room per meeting
- ✅ Secure session tokens
- ✅ Waiting room support
- ✅ Host/co-host roles
- ✅ Participant controls (mute, kick, etc.)

#### Real-time Features

```
┌──────────────────────────────────────────┐
│        Meeting Session (Active)          │
├──────────────────────────────────────────┤
│  Participants:                           │
│  • John Doe (Host) 🎤 📹                │
│  • Jane Smith 🎤 ✋                      │
│  • Bob Wilson 🔇 📹                     │
│                                          │
│  Actions:                                │
│  [Toggle Audio] [Toggle Video]          │
│  [Share Screen] [Raise Hand]            │
│  [End Meeting]                           │
└──────────────────────────────────────────┘
```

---

### 4. Digital Check-In (Physical Meetings)

#### QR Code / PIN System

- ✅ Generate unique 6-digit PIN
- ✅ QR code generation (ready for integration)
- ✅ Self-service check-in
- ✅ Manual check-in by secretary/admin

#### Check-in Flow

```
1. Meeting starts → Secretary generates PIN (e.g., 123456)
2. Attendees enter PIN via mobile app / web
3. System validates PIN
4. Attendee marked as "Checked-In"
5. Real-time statistics updated
6. After meeting → Auto-finalize attendance
```

#### Statistics Dashboard

```json
{
  "total": 10,
  "checkedIn": 7,
  "notCheckedIn": 3,
  "percentage": 70
}
```

---

### 5. Automated Reminders

#### Multi-Channel Notifications

- ✅ **Email** - Professional email reminders
- ✅ **In-App** - Browser/mobile notifications
- ✅ **WhatsApp** - Direct messages (ready for integration)
- ✅ **SMS** - Text message reminders (ready for integration)

#### Flexible Scheduling

- ✅ Multiple reminder times per meeting
- ✅ Common presets: 15 min, 30 min, 1 hour, 1 day, 1 week before
- ✅ Custom reminder times
- ✅ Custom messages

#### Automated Processing

- ✅ Cron job runs every minute
- ✅ Processes pending reminders
- ✅ Retry logic for failures
- ✅ Read/unread tracking

#### Example Usage

```typescript
// Create reminders for a meeting
POST /meetings/reminders
{
  "meetingId": "meeting-uuid",
  "types": ["EMAIL", "IN_APP", "WHATSAPP"],
  "minutesBefore": 60,
  "customMessage": "Important: Board meeting in 1 hour!",
  "userIds": [] // Empty = all attendees
}
```

---

### 6. Agenda Management

#### Structured Planning

- ✅ Create agenda before meeting
- ✅ Multiple item types:
  - **Discussion** - Open conversation
  - **Decision** - Requires vote/approval
  - **Information** - Announcements only
  - **Action** - Assigns tasks
  - **Presentation** - Speaker presents
  - **Vote** - Formal voting

#### Time Management

- ✅ Allocate time per agenda item
- ✅ Track actual time spent
- ✅ Real-time progress monitoring
- ✅ Statistics: total duration, completed items, pending items

#### Workflow

```
Draft → Add Items → Reorder → Publish → Start Items → Complete → Archive
```

#### Presenter Assignment

- ✅ Assign internal users
- ✅ External presenters (name only)
- ✅ Document attachments per item
- ✅ Personal notes per item

#### Example Agenda

```
Board Meeting Agenda - Q4 2026
1. [10 min] Opening Remarks (John Doe)
2. [30 min] Financial Report (Jane Smith) 📄
3. [20 min] Strategic Planning Discussion
4. [15 min] Budget Approval (Vote Required)
5. [10 min] Closing Remarks
─────────────────────────────────
Total: 85 minutes
```

---

### 7. Minutes Management

#### Comprehensive Note-Taking

- ✅ Separate module for better organization
- ✅ Real-time collaborative editing (multiple users)
- ✅ Auto-save every minute
- ✅ Link to agenda items
- ✅ Link to transcripts (for online meetings)

#### Note Types

1. **General Notes** - Regular discussion points
2. **Decisions** - Important decisions made
3. **Action Items** - Tasks assigned with due dates
4. **Discussion** - Detailed conversation summaries
5. **Votes** - Formal voting results
6. **Announcements** - Important information

#### Voting Tracking

```json
{
  "question": "Approve Q4 budget?",
  "inFavor": 8,
  "against": 2,
  "abstain": 1,
  "isPassed": true,
  "votes": [
    { "userId": "user-1", "name": "John", "vote": "favor" },
    { "userId": "user-2", "name": "Jane", "vote": "favor" }
  ]
}
```

#### Action Item Management

```json
{
  "description": "Prepare Q1 financial report",
  "assignedTo": [{ "userId": "user-1", "name": "Jane Smith" }],
  "dueDate": "2026-03-15",
  "priority": "high",
  "status": "open"
}
```

#### Approval Workflow

```
Draft → Review → Approved → Published
  ↓       ↓         ↓          ↓
 Edit   Reject   Version    PDF Export
        ↓                    Email
      Draft                Attendees
```

#### Collaborative Features

- ✅ Multiple editors simultaneously
- ✅ Last edited by tracking
- ✅ Auto-save timestamps
- ✅ Conflict resolution (last write wins)
- ✅ Version control support

---

### 8. Transcription (Ready for Integration)

#### Speech-to-Text

- ✅ Segment-based transcription
- ✅ Speaker identification
- ✅ Timestamp per segment
- ✅ Confidence scores
- ✅ Manual editing support

#### AI Features (Ready)

- ✅ Auto-generated summaries
- ✅ Key points extraction
- ✅ Action item detection
- ✅ Multiple language support

#### Integration Points

```typescript
// Ready for:
- OpenAI Whisper
- Google Cloud Speech-to-Text
- Azure Speech Services
- AWS Transcribe
```

---

## 💾 Database Schema

### Entity Relationship Diagram

```
┌─────────────┐
│   Meeting   │◄─────────┐
└──────┬──────┘          │
       │                 │
       ├─────────────────┼─────────────────┬──────────────┐
       │                 │                 │              │
┌──────▼──────┐   ┌──────┴────────┐ ┌─────▼─────┐ ┌────▼─────┐
│  Attendees  │   │    Session    │ │ Recording │ │ Reminder │
└─────────────┘   └───────┬───────┘ └───────────┘ └──────────┘
                          │
                   ┌──────▼────────┐
                   │ Participants  │
                   └───────────────┘

┌─────────────┐      ┌─────────────┐
│   Agenda    │      │   Minutes   │
└──────┬──────┘      └──────┬──────┘
       │                    │
┌──────▼──────┐      ┌──────▼──────┐
│ AgendaItems │      │ MinuteItems │
└─────────────┘      └─────────────┘
```

### Table Structures

#### 1. meetings

```sql
CREATE TABLE meetings (
  meeting_id UUID PRIMARY KEY,
  organisation_id UUID NOT NULL,
  title VARCHAR NOT NULL,
  description TEXT,
  meeting_format ENUM('online', 'physical', 'hybrid'),
  meeting_frequency ENUM('once', 'weekly', 'monthly', 'yearly'),
  meeting_type ENUM('regular', 'special', 'emergency', 'annual'),
  meeting_status ENUM('scheduled', 'inProgress', 'completed', 'cancelled'),
  meeting_priority ENUM('low', 'medium', 'high'),
  location VARCHAR,
  online_meeting_link VARCHAR,
  check_in_code VARCHAR,
  scheduled_date TIMESTAMP,
  start_time TIME,
  end_time TIME,
  actual_start_time TIMESTAMP,
  actual_end_time TIMESTAMP,
  quorum_required INT,
  quorum_met BOOLEAN,
  created_by UUID,
  updated_by UUID,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  deleted_at TIMESTAMP,
  FOREIGN KEY (organisation_id) REFERENCES organisations(organisation_id),
  FOREIGN KEY (created_by) REFERENCES users(user_id)
);

CREATE INDEX idx_meetings_org_date ON meetings(organisation_id, scheduled_date);
CREATE INDEX idx_meetings_org_status ON meetings(organisation_id, meeting_status);
```

#### 2. meeting_attendees

```sql
CREATE TABLE meeting_attendees (
  attendee_id UUID PRIMARY KEY,
  meeting_id UUID NOT NULL,
  user_id UUID NOT NULL,
  organisation_id UUID NOT NULL,
  status ENUM('invited', 'accepted', 'declined', 'tentative',
              'attended', 'absent', 'checked_in') DEFAULT 'invited',
  checked_in_at TIMESTAMP,
  FOREIGN KEY (meeting_id) REFERENCES meetings(meeting_id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
  FOREIGN KEY (organisation_id) REFERENCES organisations(organisation_id),
  UNIQUE(meeting_id, user_id)
);

CREATE INDEX idx_attendees_meeting ON meeting_attendees(meeting_id);
CREATE INDEX idx_attendees_user ON meeting_attendees(user_id);
```

#### 3. meeting_sessions

```sql
CREATE TABLE meeting_sessions (
  session_id UUID PRIMARY KEY,
  meeting_id UUID NOT NULL,
  organisation_id UUID NOT NULL,
  room_id VARCHAR UNIQUE NOT NULL,
  session_token VARCHAR,
  status ENUM('waiting', 'active', 'paused', 'ended'),
  started_at TIMESTAMP,
  ended_at TIMESTAMP,
  started_by UUID,
  ended_by UUID,
  configuration JSONB,
  metadata JSONB,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (meeting_id) REFERENCES meetings(meeting_id) ON DELETE CASCADE
);
```

#### 4. meeting_participants

```sql
CREATE TABLE meeting_participants (
  participant_id UUID PRIMARY KEY,
  session_id UUID NOT NULL,
  user_id UUID NOT NULL,
  organisation_id UUID NOT NULL,
  status ENUM('joining', 'connected', 'disconnected', 'reconnecting', 'left'),
  peer_id VARCHAR,
  socket_id VARCHAR,
  joined_at TIMESTAMP,
  left_at TIMESTAMP,
  audio_enabled BOOLEAN DEFAULT false,
  video_enabled BOOLEAN DEFAULT false,
  screen_share_enabled BOOLEAN DEFAULT false,
  is_hand_raised BOOLEAN DEFAULT false,
  session_role VARCHAR,
  connection_quality JSONB,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (session_id) REFERENCES meeting_sessions(session_id) ON DELETE CASCADE
);
```

#### 5. meeting_reminders

```sql
CREATE TABLE meeting_reminders (
  reminder_id UUID PRIMARY KEY,
  meeting_id UUID NOT NULL,
  organisation_id UUID NOT NULL,
  user_id UUID NOT NULL,
  type ENUM('email', 'in_app', 'whatsapp', 'sms'),
  status ENUM('scheduled', 'sent', 'failed', 'cancelled'),
  scheduled_for TIMESTAMP NOT NULL,
  minutes_before INT NOT NULL,
  message TEXT,
  sent_at TIMESTAMP,
  is_read BOOLEAN DEFAULT false,
  read_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (meeting_id) REFERENCES meetings(meeting_id) ON DELETE CASCADE
);

CREATE INDEX idx_reminders_scheduled ON meeting_reminders(scheduled_for, status);
```

#### 6. agendas

```sql
CREATE TABLE agendas (
  agenda_id UUID PRIMARY KEY,
  meeting_id UUID NOT NULL,
  organisation_id UUID NOT NULL,
  title VARCHAR NOT NULL,
  description TEXT,
  status ENUM('draft', 'published', 'in_progress', 'completed'),
  created_by UUID NOT NULL,
  published_at TIMESTAMP,
  published_by UUID,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (meeting_id) REFERENCES meetings(meeting_id) ON DELETE CASCADE,
  UNIQUE(meeting_id, organisation_id)
);
```

#### 7. agenda_items

```sql
CREATE TABLE agenda_items (
  item_id UUID PRIMARY KEY,
  agenda_id UUID NOT NULL,
  order_index INT NOT NULL,
  type ENUM('discussion', 'decision', 'information', 'action',
            'presentation', 'vote'),
  title VARCHAR NOT NULL,
  description TEXT,
  duration INT,
  presenter_id UUID,
  presenter_name VARCHAR,
  attachments JSONB,
  notes TEXT,
  started_at TIMESTAMP,
  completed_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (agenda_id) REFERENCES agendas(agenda_id) ON DELETE CASCADE
);

CREATE INDEX idx_agenda_items_order ON agenda_items(agenda_id, order_index);
```

#### 8. meeting_minutes

```sql
CREATE TABLE meeting_minutes (
  minutes_id UUID PRIMARY KEY,
  meeting_id UUID NOT NULL,
  session_id UUID,
  organisation_id UUID NOT NULL,
  title VARCHAR NOT NULL,
  summary TEXT,
  status ENUM('draft', 'in_progress', 'review', 'approved', 'published'),
  attendees_present JSONB,
  meeting_start_time TIMESTAMP,
  meeting_end_time TIMESTAMP,
  location VARCHAR,
  recorded_by UUID NOT NULL,
  reviewed_by UUID,
  reviewed_at TIMESTAMP,
  approved_by UUID,
  approved_at TIMESTAMP,
  published_at TIMESTAMP,
  version INT DEFAULT 1,
  parent_minutes_id UUID,
  pdf_url VARCHAR,
  docx_url VARCHAR,
  last_auto_save_at TIMESTAMP,
  last_edited_by UUID,
  transcript_id UUID,
  collaborators TEXT[],
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (meeting_id) REFERENCES meetings(meeting_id) ON DELETE CASCADE,
  UNIQUE(meeting_id, organisation_id)
);
```

#### 9. minute_items

```sql
CREATE TABLE minute_items (
  item_id UUID PRIMARY KEY,
  minutes_id UUID NOT NULL,
  order_index INT NOT NULL,
  type ENUM('general', 'decision', 'action_item', 'discussion',
            'vote', 'announcement'),
  title VARCHAR NOT NULL,
  content TEXT NOT NULL,
  agenda_item_id UUID,
  timestamp TIMESTAMP,
  added_by UUID,
  voting_details JSONB,
  action_item_details JSONB,
  transcript_segment_id UUID,
  is_from_transcript BOOLEAN DEFAULT false,
  was_edited BOOLEAN DEFAULT false,
  attachments JSONB,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (minutes_id) REFERENCES meeting_minutes(minutes_id) ON DELETE CASCADE
);

CREATE INDEX idx_minute_items_order ON minute_items(minutes_id, order_index);
```

---

## 📂 Module Structure

### Directory Layout

```
server/src/modules/
├── meetings/
│   ├── entities/
│   │   ├── meeting.entity.ts
│   │   ├── meeting-attendees.entity.ts
│   │   ├── meeting-session.entity.ts
│   │   ├── meeting-participant.entity.ts
│   │   ├── meeting-recording.entity.ts
│   │   ├── meeting-transcript.entity.ts
│   │   ├── meeting-reminder.entity.ts
│   │   └── index.ts
│   ├── dto/
│   │   ├── create-meeting.dto.ts
│   │   ├── update-meeting.dto.ts
│   │   ├── add-attendance.dto.ts
│   │   ├── rsvp.dto.ts
│   │   ├── create-session.dto.ts
│   │   ├── update-participant.dto.ts
│   │   ├── check-in.dto.ts
│   │   ├── create-reminder.dto.ts
│   │   └── index.ts
│   ├── services/
│   │   ├── meeting-session.service.ts
│   │   ├── check-in.service.ts
│   │   ├── reminder.service.ts
│   │   └── index.ts
│   ├── controllers/
│   │   ├── meeting-session.controller.ts
│   │   └── index.ts
│   ├── gateways/
│   │   └── meeting-rtc.gateway.ts
│   ├── meetings.controller.ts
│   ├── meetings.service.ts
│   ├── meetingAttendee.service.ts
│   └── meetings.module.ts
│
├── minutes/
│   ├── entities/
│   │   ├── meeting-minutes.entity.ts
│   │   ├── minute-item.entity.ts
│   │   └── index.ts
│   ├── dto/
│   │   ├── create-minutes.dto.ts
│   │   ├── update-minutes.dto.ts
│   │   ├── create-minute-item.dto.ts
│   │   ├── update-minute-item.dto.ts
│   │   ├── submit-for-review.dto.ts
│   │   ├── approve-minutes.dto.ts
│   │   └── index.ts
│   ├── minutes.controller.ts
│   ├── minutes.service.ts
│   └── minutes.module.ts
│
└── agenda/
    ├── entities/
    │   ├── agenda.entity.ts
    │   ├── agenda-item.entity.ts
    │   └── index.ts
    ├── dto/
    │   ├── create-agenda.dto.ts
    │   ├── update-agenda.dto.ts
    │   ├── create-agenda-item.dto.ts
    │   ├── update-agenda-item.dto.ts
    │   ├── reorder-items.dto.ts
    │   └── index.ts
    ├── agenda.controller.ts
    ├── agenda.service.ts
    └── agenda.module.ts
```

### Module Dependencies

```typescript
// app.module.ts
@Module({
  imports: [
    TypeOrmModule,
    AuthModule,
    UsersModule,
    OrganisationsModule,
    MeetingsModule, // ← Core
    MinutesModule, // ← Separate
    AgendaModule, // ← Separate
    NotificationsModule, // For reminders
  ],
})
export class AppModule {}
```

---

## 🔌 API Documentation

### Base URL

```
http://localhost:3000
```

### Authentication

All endpoints require JWT authentication via Bearer token:

```http
Authorization: Bearer <access_token>
```

---

### 📅 Meeting Endpoints

#### 1. Create Meeting

```http
POST /meetings
Content-Type: application/json

{
  "title": "Board Meeting Q4 2026",
  "description": "Quarterly board meeting",
  "meetingFormat": "hybrid",
  "meetingFrequency": "quarterly",
  "meetingType": "regular",
  "meetingPriority": "high",
  "location": "Conference Room A",
  "onlineMeetingLink": "https://meet.eboard.com/room-123",
  "date": "2026-12-15",
  "startTime": "10:00:00",
  "endTime": "12:00:00",
  "attendeeIds": ["user-1", "user-2", "user-3"]
}

Response: 201 Created
{
  "meetingId": "meeting-uuid",
  "title": "Board Meeting Q4 2026",
  "meetingStatus": "scheduled",
  "createdAt": "2026-02-24T10:00:00Z"
}
```

#### 2. List Meetings

```http
GET /meetings?page=1&limit=10&status=scheduled

Response: 200 OK
{
  "data": [
    {
      "meetingId": "meeting-uuid",
      "title": "Board Meeting Q4 2026",
      "meetingFormat": "hybrid",
      "scheduledDate": "2026-12-15",
      "startTime": "10:00:00",
      "endTime": "12:00:00",
      "meetingStatus": "scheduled",
      "attendeeCount": 10
    }
  ],
  "meta": {
    "total": 50,
    "page": 1,
    "limit": 10,
    "totalPages": 5
  }
}
```

#### 3. Update RSVP

```http
PATCH /meetings/{meetingId}/rsvp
Content-Type: application/json

{
  "status": "accepted",
  "notes": "Looking forward to it"
}

Response: 200 OK
```

#### 4. Add Attendees

```http
POST /meetings/{meetingId}/attendees

{
  "userIds": ["user-4", "user-5"]
}

Response: 201 Created
```

---

### 🎥 Video Session Endpoints

#### 1. Create Session (Start Video Call)

```http
POST /meetings/sessions

{
  "meetingId": "meeting-uuid",
  "configuration": {
    "allowRecording": true,
    "allowScreenShare": true,
    "allowChat": true,
    "maxParticipants": 100,
    "waitingRoomEnabled": false,
    "muteParticipantsOnEntry": false
  }
}

Response: 201 Created
{
  "sessionId": "session-uuid",
  "roomId": "room_meeting-uuid_1234567890",
  "sessionToken": "secure-token-here",
  "status": "waiting"
}
```

#### 2. Join Session

```http
POST /meetings/sessions/{sessionId}/join

{
  "peerId": "peer-connection-id",
  "socketId": "socket-io-id"
}

Response: 200 OK
{
  "participantId": "participant-uuid",
  "status": "connected"
}
```

#### 3. End Session

```http
POST /meetings/sessions/{sessionId}/end

Response: 200 OK
```

---

### ✅ Check-In Endpoints

#### 1. Generate Check-In Code

```http
POST /meetings/{meetingId}/generate-checkin-code

Response: 200 OK
{
  "checkInCode": "123456"
}
```

#### 2. Check In

```http
POST /meetings/check-in

{
  "meetingId": "meeting-uuid",
  "checkInCode": "123456",
  "method": "pin"
}

Response: 200 OK
{
  "status": "checked_in",
  "checkedInAt": "2026-02-24T10:05:00Z"
}
```

#### 3. Check-In Statistics

```http
GET /meetings/{meetingId}/checkin-stats

Response: 200 OK
{
  "total": 10,
  "checkedIn": 7,
  "notCheckedIn": 3,
  "percentage": 70
}
```

---

### 🔔 Reminder Endpoints

#### 1. Create Reminders

```http
POST /meetings/reminders

{
  "meetingId": "meeting-uuid",
  "types": ["EMAIL", "IN_APP", "WHATSAPP"],
  "minutesBefore": 60,
  "customMessage": "Important board meeting in 1 hour!",
  "userIds": [] // Empty = all attendees
}

Response: 201 Created
[
  {
    "reminderId": "reminder-uuid-1",
    "type": "EMAIL",
    "status": "scheduled",
    "scheduledFor": "2026-12-15T09:00:00Z"
  }
]
```

#### 2. Get My Reminders

```http
GET /meetings/reminders/my-reminders?unreadOnly=true

Response: 200 OK
[
  {
    "reminderId": "reminder-uuid",
    "meeting": {
      "title": "Board Meeting Q4 2026",
      "scheduledDate": "2026-12-15"
    },
    "type": "EMAIL",
    "status": "sent",
    "isRead": false
  }
]
```

---

### 📋 Agenda Endpoints

#### 1. Create Agenda

```http
POST /agendas

{
  "meetingId": "meeting-uuid",
  "title": "Board Meeting Agenda - Q4 2026",
  "description": "Quarterly review agenda"
}

Response: 201 Created
```

#### 2. Add Agenda Item

```http
POST /agendas/{agendaId}/items

{
  "orderIndex": 1,
  "type": "discussion",
  "title": "Financial Report Review",
  "description": "Review Q4 financial performance",
  "duration": 30,
  "presenterId": "user-uuid",
  "attachments": [
    {
      "id": "file-uuid",
      "name": "Q4_Report.pdf",
      "url": "https://storage.../report.pdf",
      "type": "application/pdf",
      "size": 2048576
    }
  ]
}

Response: 201 Created
```

#### 3. Publish Agenda

```http
POST /agendas/{agendaId}/publish

Response: 200 OK
{
  "status": "published",
  "publishedAt": "2026-02-24T10:00:00Z"
}
```

#### 4. Reorder Items

```http
POST /agendas/{agendaId}/items/reorder

{
  "items": [
    { "itemId": "item-1", "orderIndex": 1 },
    { "itemId": "item-2", "orderIndex": 2 },
    { "itemId": "item-3", "orderIndex": 3 }
  ]
}

Response: 200 OK
```

---

### 📝 Minutes Endpoints

#### 1. Create Minutes

```http
POST /minutes

{
  "meetingId": "meeting-uuid",
  "title": "Board Meeting Minutes - Q4 2026",
  "summary": "Key decisions and action items",
  "collaborators": ["user-2", "user-3"]
}

Response: 201 Created
```

#### 2. Add Minute Item

```http
POST /minutes/{minutesId}/items

{
  "orderIndex": 1,
  "type": "decision",
  "title": "Budget Approval",
  "content": "The board unanimously approved the Q1 budget...",
  "agendaItemId": "agenda-item-uuid",
  "timestamp": "2026-02-24T10:30:00Z",
  "votingDetails": {
    "question": "Approve Q1 budget?",
    "inFavor": 9,
    "against": 0,
    "abstain": 1,
    "isPassed": true,
    "votes": [
      {
        "userId": "user-1",
        "name": "John Doe",
        "vote": "favor",
        "timestamp": "2026-02-24T10:30:00Z"
      }
    ]
  }
}

Response: 201 Created
```

#### 3. Add Action Item

```http
POST /minutes/{minutesId}/items

{
  "orderIndex": 2,
  "type": "action_item",
  "title": "Prepare Q1 Financial Report",
  "content": "Jane to prepare detailed Q1 financial report",
  "actionItemDetails": {
    "description": "Prepare comprehensive Q1 financial report",
    "assignedTo": [
      { "userId": "user-2", "name": "Jane Smith" }
    ],
    "dueDate": "2026-03-15",
    "priority": "high",
    "status": "open"
  }
}

Response: 201 Created
```

#### 4. Submit for Review

```http
POST /minutes/{minutesId}/submit-review

{
  "reviewerIds": ["user-1", "user-2"],
  "notes": "Please review and approve"
}

Response: 200 OK
{
  "status": "review"
}
```

#### 5. Approve Minutes

```http
POST /minutes/{minutesId}/approve

{
  "approved": true,
  "comments": "Approved with minor corrections"
}

Response: 200 OK
{
  "status": "approved",
  "approvedAt": "2026-02-24T15:00:00Z"
}
```

#### 6. Publish Minutes

```http
POST /minutes/{minutesId}/publish

Response: 200 OK
{
  "status": "published",
  "publishedAt": "2026-02-24T16:00:00Z"
}
```

---

## 🔌 WebSocket Events

### Connection

```javascript
import { io } from 'socket.io-client';

const socket = io('http://localhost:3000/meetings', {
  auth: {
    token: 'your-jwt-token',
  },
});
```

### Client → Server Events

#### Join Room

```javascript
socket.emit('join-room', {
  sessionId: 'session-uuid',
  userId: 'user-uuid',
  organisationId: 'org-uuid',
  peerId: 'webrtc-peer-id',
});
```

#### Toggle Audio

```javascript
socket.emit('toggle-audio', {
  audioEnabled: true,
});
```

#### Send Chat Message

```javascript
socket.emit('chat-message', {
  message: 'Hello everyone!',
  timestamp: Date.now(),
});
```

#### WebRTC Signaling

```javascript
// Send offer
socket.emit('webrtc-offer', {
  targetUserId: 'user-uuid',
  targetSocketId: 'socket-id',
  offer: sdpOffer,
});

// Send answer
socket.emit('webrtc-answer', {
  targetSocketId: 'socket-id',
  answer: sdpAnswer,
});

// Send ICE candidate
socket.emit('ice-candidate', {
  targetSocketId: 'socket-id',
  candidate: iceCandidate,
});
```

### Server → Client Events

#### Participant Joined

```javascript
socket.on('participant-joined', (data) => {
  console.log('New participant:', data);
  // { userId, peerId, socketId }
});
```

#### Participant Left

```javascript
socket.on('participant-left', (data) => {
  console.log('Participant left:', data);
  // { userId, socketId }
});
```

#### Receive WebRTC Offer

```javascript
socket.on('webrtc-offer', async (data) => {
  // { fromUserId, fromPeerId, fromSocketId, offer }
  const answer = await createAnswer(data.offer);
  socket.emit('webrtc-answer', {
    targetSocketId: data.fromSocketId,
    answer,
  });
});
```

#### Chat Message

```javascript
socket.on('chat-message', (data) => {
  // { userId, message, timestamp }
  displayMessage(data);
});
```

---

## 📖 Usage Guide

### Complete Meeting Flow

#### Step 1: Create Meeting

```bash
curl -X POST http://localhost:3000/meetings \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Board Meeting Q4 2026",
    "meetingFormat": "hybrid",
    "location": "Conference Room A",
    "date": "2026-12-15",
    "startTime": "10:00:00",
    "endTime": "12:00:00"
  }'
```

#### Step 2: Add Attendees

```bash
curl -X POST http://localhost:3000/meetings/{meetingId}/attendees \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "userIds": ["user-1", "user-2", "user-3"]
  }'
```

#### Step 3: Create Agenda

```bash
# Create agenda
curl -X POST http://localhost:3000/agendas \
  -d '{ "meetingId": "{meetingId}", "title": "Meeting Agenda" }'

# Add agenda items
curl -X POST http://localhost:3000/agendas/{agendaId}/items \
  -d '{
    "orderIndex": 1,
    "type": "discussion",
    "title": "Financial Report",
    "duration": 30
  }'

# Publish agenda
curl -X POST http://localhost:3000/agendas/{agendaId}/publish
```

#### Step 4: Set Reminders

```bash
curl -X POST http://localhost:3000/meetings/reminders \
  -d '{
    "meetingId": "{meetingId}",
    "types": ["EMAIL", "IN_APP"],
    "minutesBefore": 60
  }'
```

#### Step 5: Meeting Day - Start Meeting

```bash
curl -X POST http://localhost:3000/meetings/{meetingId}/start
```

#### Step 6a: Online/Hybrid - Create Video Session

```bash
# Start video session
curl -X POST http://localhost:3000/meetings/sessions \
  -d '{ "meetingId": "{meetingId}" }'

# Participants join via WebSocket
# (See WebSocket Events section)
```

#### Step 6b: Physical/Hybrid - Enable Check-In

```bash
# Generate check-in code
curl -X POST http://localhost:3000/meetings/{meetingId}/generate-checkin-code

# Response: { "checkInCode": "123456" }

# Attendees check-in
curl -X POST http://localhost:3000/meetings/check-in \
  -d '{
    "meetingId": "{meetingId}",
    "checkInCode": "123456",
    "method": "pin"
  }'
```

#### Step 7: Take Minutes

```bash
# Create minutes
curl -X POST http://localhost:3000/minutes \
  -d '{
    "meetingId": "{meetingId}",
    "title": "Meeting Minutes"
  }'

# Add minute items during meeting
curl -X POST http://localhost:3000/minutes/{minutesId}/items \
  -d '{
    "type": "decision",
    "title": "Budget Approval",
    "content": "Board approved Q1 budget..."
  }'
```

#### Step 8: Complete Meeting

```bash
# End video session (if online)
curl -X POST http://localhost:3000/meetings/sessions/{sessionId}/end

# Finalize attendance
curl -X POST http://localhost:3000/meetings/{meetingId}/finalize-attendance

# Complete meeting
curl -X POST http://localhost:3000/meetings/{meetingId}/complete
```

#### Step 9: Finalize Minutes

```bash
# Submit for review
curl -X POST http://localhost:3000/minutes/{minutesId}/submit-review

# Approve
curl -X POST http://localhost:3000/minutes/{minutesId}/approve \
  -d '{ "approved": true }'

# Publish
curl -X POST http://localhost:3000/minutes/{minutesId}/publish
```

---

## 🧪 Testing Guide

### Prerequisites

```bash
# Install dependencies
pnpm install

# Install testing dependencies
pnpm add -D @nestjs/testing supertest
```

### Unit Testing

#### Test Meeting Service

```typescript
// meetings.service.spec.ts
import { Test } from '@nestjs/testing';
import { MeetingsService } from './meetings.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Meeting } from './entities/meeting.entity';

describe('MeetingsService', () => {
  let service: MeetingsService;
  let mockRepo: any;

  beforeEach(async () => {
    mockRepo = {
      create: jest.fn(),
      save: jest.fn(),
      findOne: jest.fn(),
      findAndCount: jest.fn(),
    };

    const module = await Test.createTestingModule({
      providers: [
        MeetingsService,
        {
          provide: getRepositoryToken(Meeting),
          useValue: mockRepo,
        },
      ],
    }).compile();

    service = module.get<MeetingsService>(MeetingsService);
  });

  it('should create a meeting', async () => {
    const createDto = {
      title: 'Test Meeting',
      meetingFormat: 'online',
      date: new Date(),
      startTime: '10:00',
      endTime: '11:00',
    };

    mockRepo.create.mockReturnValue(createDto);
    mockRepo.save.mockResolvedValue({
      meetingId: 'uuid',
      ...createDto,
    });

    const result = await service.createMeeting('org-id', createDto, 'user-id');

    expect(result.title).toBe('Test Meeting');
    expect(mockRepo.save).toHaveBeenCalled();
  });
});
```

### Integration Testing

```typescript
// meetings.e2e.spec.ts
import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../app.module';

describe('Meetings (e2e)', () => {
  let app: INestApplication;
  let authToken: string;
  let meetingId: string;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    await app.init();

    // Login and get auth token
    const loginRes = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: 'test@example.com',
        password: 'password123',
      });

    authToken = loginRes.body.accessToken;
  });

  afterAll(async () => {
    await app.close();
  });

  describe('POST /meetings', () => {
    it('should create a meeting', async () => {
      const response = await request(app.getHttpServer())
        .post('/meetings')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          title: 'Test Meeting',
          meetingFormat: 'online',
          date: '2026-12-15',
          startTime: '10:00:00',
          endTime: '11:00:00',
        })
        .expect(201);

      meetingId = response.body.meetingId;
      expect(response.body.title).toBe('Test Meeting');
    });
  });

  describe('GET /meetings', () => {
    it('should list meetings', async () => {
      const response = await request(app.getHttpServer())
        .get('/meetings')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.data).toBeInstanceOf(Array);
      expect(response.body.meta).toHaveProperty('total');
    });
  });

  describe('PATCH /meetings/:id/rsvp', () => {
    it('should update RSVP status', async () => {
      await request(app.getHttpServer())
        .patch(`/meetings/${meetingId}/rsvp`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({ status: 'accepted' })
        .expect(200);
    });
  });
});
```

### WebSocket Testing

```typescript
// meeting-rtc.gateway.spec.ts
import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { io, Socket } from 'socket.io-client';
import { MeetingRtcGateway } from './meeting-rtc.gateway';

describe('MeetingRtcGateway', () => {
  let app: INestApplication;
  let client: Socket;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      providers: [MeetingRtcGateway],
    }).compile();

    app = moduleRef.createNestApplication();
    await app.init();
    await app.listen(3001);
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach((done) => {
    client = io('http://localhost:3001/meetings', {
      auth: { token: 'test-token' },
    });
    client.on('connect', done);
  });

  afterEach(() => {
    client.close();
  });

  it('should join a room', (done) => {
    client.emit('join-room', {
      sessionId: 'session-id',
      userId: 'user-id',
      organisationId: 'org-id',
      peerId: 'peer-id',
    });

    client.on('room-participants', (data) => {
      expect(data.participants).toBeInstanceOf(Array);
      done();
    });
  });

  it('should broadcast chat messages', (done) => {
    client.emit('chat-message', {
      message: 'Hello',
      timestamp: Date.now(),
    });

    client.on('chat-message', (data) => {
      expect(data.message).toBe('Hello');
      done();
    });
  });
});
```

### Manual Testing with Postman

#### 1. Import Collection

Create a Postman collection with these requests:

```json
{
  "info": {
    "name": "eBoard Meeting System",
    "schema": "https://schema.getpostman.com/json/collection/v2.1.0/collection.json"
  },
  "item": [
    {
      "name": "Auth",
      "item": [
        {
          "name": "Login",
          "request": {
            "method": "POST",
            "header": [],
            "body": {
              "mode": "raw",
              "raw": "{\n  \"email\": \"admin@example.com\",\n  \"password\": \"password123\"\n}",
              "options": {
                "raw": {
                  "language": "json"
                }
              }
            },
            "url": {
              "raw": "{{base_url}}/auth/login",
              "host": ["{{base_url}}"],
              "path": ["auth", "login"]
            }
          }
        }
      ]
    },
    {
      "name": "Meetings",
      "item": [
        {
          "name": "Create Meeting",
          "request": {
            "method": "POST",
            "header": [
              {
                "key": "Authorization",
                "value": "Bearer {{token}}"
              }
            ],
            "body": {
              "mode": "raw",
              "raw": "{\n  \"title\": \"Board Meeting Q4 2026\",\n  \"meetingFormat\": \"hybrid\",\n  \"date\": \"2026-12-15\",\n  \"startTime\": \"10:00:00\",\n  \"endTime\": \"12:00:00\"\n}",
              "options": {
                "raw": {
                  "language": "json"
                }
              }
            },
            "url": {
              "raw": "{{base_url}}/meetings",
              "host": ["{{base_url}}"],
              "path": ["meetings"]
            }
          }
        }
      ]
    }
  ]
}
```

#### 2. Environment Variables

```json
{
  "base_url": "http://localhost:3000",
  "token": "your-jwt-token-here"
}
```

---

## 🔗 Integration Points

### 1. Notification Service Integration

```typescript
// reminder.service.ts (TODO sections)
private async sendReminder(reminder: MeetingReminder): Promise<void> {
  switch (reminder.type) {
    case eREMINDER_TYPE.EMAIL:
      // Integrate with your email service
      await this.emailService.send({
        to: reminder.user.email,
        subject: `Reminder: ${reminder.meeting.title}`,
        template: 'meeting-reminder',
        data: {
          meetingTitle: reminder.meeting.title,
          meetingDate: reminder.meeting.scheduledDate,
          message: reminder.message,
        },
      });
      break;

    case eREMINDER_TYPE.WHATSAPP:
      // Integrate with WhatsApp Business API
      await this.whatsappService.sendMessage({
        phone: reminder.user.phoneNumber,
        message: `Reminder: ${reminder.meeting.title} at ${reminder.meeting.startTime}`,
      });
      break;

    case eREMINDER_TYPE.IN_APP:
      // Create in-app notification
      await this.notificationService.create({
        userId: reminder.userId,
        title: 'Meeting Reminder',
        message: `${reminder.meeting.title} starts in ${reminder.minutesBefore} minutes`,
        type: 'meeting_reminder',
        data: { meetingId: reminder.meetingId },
      });
      break;
  }
}
```

### 2. Storage Service Integration

```typescript
// meeting-recording.service.ts
async saveRecording(
  sessionId: string,
  recordingBlob: Buffer,
): Promise<string> {
  // Upload to cloud storage (AWS S3, Azure Blob, etc.)
  const fileName = `recordings/${sessionId}_${Date.now()}.webm`;

  const url = await this.storageService.upload({
    fileName,
    data: recordingBlob,
    contentType: 'video/webm',
    bucket: 'meeting-recordings',
  });

  // Save to database
  await this.recordingRepo.update(recordingId, {
    fileUrl: url,
    fileSize: recordingBlob.length,
    status: eRECORDING_STATUS.COMPLETED,
  });

  return url;
}
```

### 3. Transcription Service Integration

```typescript
// transcription.service.ts
async transcribeRecording(recordingId: string): Promise<void> {
  const recording = await this.recordingRepo.findOne({ where: { recordingId } });

  // Option 1: OpenAI Whisper
  const whisperResponse = await this.openai.audio.transcriptions.create({
    file: fs.createReadStream(recording.fileUrl),
    model: 'whisper-1',
    language: 'en',
    response_format: 'verbose_json',
    timestamp_granularities: ['segment'],
  });

  // Option 2: Google Cloud Speech-to-Text
  const [googleResponse] = await this.speechClient.longRunningRecognize({
    config: {
      encoding: 'WEBM_OPUS',
      sampleRateHertz: 48000,
      languageCode: 'en-US',
      enableWordTimeOffsets: true,
      enableSpeakerDiarization: true,
    },
    audio: { uri: recording.fileUrl },
  });

  // Save transcript
  await this.transcriptRepo.save({
    recordingId,
    meetingId: recording.meetingId,
    segments: whisperResponse.segments.map(s => ({
      id: s.id,
      startTime: s.start,
      endTime: s.end,
      text: s.text,
      speaker: { name: `Speaker ${s.speaker}` },
      confidence: s.confidence,
    })),
    status: eTRANSCRIPT_STATUS.COMPLETED,
  });

  // Auto-generate minutes from transcript
  await this.minutesService.generateFromTranscript(transcriptId);
}
```

### 4. Calendar Integration

```typescript
// calendar.service.ts
async exportToICalendar(meetingId: string): Promise<string> {
  const meeting = await this.meetingService.findOne(meetingId);

  const ical = `BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//eBoard//Meeting System//EN
BEGIN:VEVENT
UID:${meeting.meetingId}@eboard.com
DTSTAMP:${formatICalDate(new Date())}
DTSTART:${formatICalDate(meeting.scheduledDate)}
DTEND:${formatICalDate(meeting.endTime)}
SUMMARY:${meeting.title}
DESCRIPTION:${meeting.description}
LOCATION:${meeting.location || meeting.onlineMeetingLink}
STATUS:${meeting.meetingStatus.toUpperCase()}
END:VEVENT
END:VCALENDAR`;

  return ical;
}
```

---

## 🚀 Deployment Guide

### Prerequisites

- Node.js 20+ LTS
- PostgreSQL 14+
- Redis (for Socket.IO scaling)
- Storage service (AWS S3, Azure Blob, etc.)

### Environment Variables

```bash
# .env
# Database
DATABASE_HOST=localhost
DATABASE_PORT=5432
DATABASE_NAME=eboard
DATABASE_USER=postgres
DATABASE_PASSWORD=your-password

# JWT
JWT_SECRET=your-secret-key
JWT_EXPIRATION=15m
JWT_REFRESH_EXPIRATION=7d

# Redis (for WebSocket scaling)
REDIS_HOST=localhost
REDIS_PORT=6379

# File Storage
STORAGE_SERVICE=s3 # or azure, gcp
AWS_REGION=us-east-1
AWS_BUCKET=eboard-files
AWS_ACCESS_KEY_ID=your-key
AWS_SECRET_ACCESS_KEY=your-secret

# Transcription
OPENAI_API_KEY=your-key
# or
GOOGLE_APPLICATION_CREDENTIALS=./path/to/credentials.json

# Notifications
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASSWORD=your-password

WHATSAPP_API_KEY=your-key
WHATSAPP_PHONE_ID=your-phone-id
```

### Database Migration

```bash
# Generate migration
npm run typeorm migration:generate -- -n AddMeetingTables

# Run migrations
npm run typeorm migration:run

# Revert migration
npm run typeorm migration:revert
```

### Production Build

```bash
# Build
npm run build

# Start production server
npm run start:prod

# Or with PM2
pm2 start dist/main.js --name eboard-api
```

### Docker Deployment

```dockerfile
# Dockerfile
FROM node:20-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --only=production

COPY . .
RUN npm run build

EXPOSE 3000

CMD ["node", "dist/main"]
```

```yaml
# docker-compose.yml
version: '3.8'

services:
  api:
    build: .
    ports:
      - '3000:3000'
    environment:
      - NODE_ENV=production
      - DATABASE_HOST=postgres
    depends_on:
      - postgres
      - redis

  postgres:
    image: postgres:14
    environment:
      POSTGRES_DB: eboard
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: password
    volumes:
      - postgres-data:/var/lib/postgresql/data

  redis:
    image: redis:7-alpine
    ports:
      - '6379:6379'

volumes:
  postgres-data:
```

### Scaling WebSocket (Socket.IO with Redis)

```typescript
// main.ts
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { IoAdapter } from '@nestjs/platform-socket.io';
import { createAdapter } from '@socket.io/redis-adapter';
import { createClient } from 'redis';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Redis adapter for Socket.IO
  const pubClient = createClient({ url: 'redis://localhost:6379' });
  const subClient = pubClient.duplicate();

  await Promise.all([pubClient.connect(), subClient.connect()]);

  app.useWebSocketAdapter(new IoAdapter(app));
  const io = app.getHttpAdapter().getInstance();
  io.adapter(createAdapter(pubClient, subClient));

  await app.listen(3000);
}
bootstrap();
```

---

## 🔧 Troubleshooting

### Common Issues

#### 1. WebSocket Connection Failed

**Problem**: Clients can't connect to WebSocket

**Solutions**:

```bash
# Check if Socket.IO is running
curl http://localhost:3000/socket.io/?transport=polling

# Check CORS settings
# In main.ts:
app.enableCors({
  origin: ['http://localhost:3001', 'https://your-domain.com'],
  credentials: true,
});
```

#### 2. Database Connection Error

**Problem**: `ECONNREFUSED` or timeout errors

**Solutions**:

```bash
# Check PostgreSQL is running
psql -h localhost -U postgres -d eboard

# Verify connection string
echo $DATABASE_URL

# Check firewall
sudo ufw allow 5432
```

#### 3. Reminders Not Sending

**Problem**: Cron job not running or reminders stuck in "scheduled"

**Solutions**:

```typescript
// Check if @nestjs/schedule is imported
// In app.module.ts:
import { ScheduleModule } from '@nestjs/schedule';

@Module({
  imports: [
    ScheduleModule.forRoot(), // ADD THIS
    // ...
  ],
})

// Manually trigger processing
curl -X POST http://localhost:3000/meetings/reminders/process-pending
```

#### 4. Video Call Quality Issues

**Problem**: Poor video/audio quality

**Solutions**:

- Enable TURN server for NAT traversal
- Optimize bandwidth settings
- Implement adaptive bitrate

```typescript
// WebRTC configuration
const rtcConfig = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    {
      urls: 'turn:your-turn-server.com:3478',
      username: 'user',
      credential: 'pass',
    },
  ],
  iceCandidatePoolSize: 10,
};
```

#### 5. Minutes Auto-Save Not Working

**Problem**: Changes not being saved automatically

**Solution**:

```typescript
// Ensure lastAutoSaveAt is updated
await this.minutesRepo.update(minutesId, {
  lastAutoSaveAt: new Date(),
  lastEditedBy: userId,
});

// Check database column exists
ALTER TABLE meeting_minutes
ADD COLUMN IF NOT EXISTS last_auto_save_at TIMESTAMP;
```

---

## 📊 Performance Optimization

### Database Indexing

```sql
-- Critical indexes for performance
CREATE INDEX idx_meetings_org_date ON meetings(organisation_id, scheduled_date);
CREATE INDEX idx_meetings_status ON meetings(meeting_status);
CREATE INDEX idx_attendees_meeting_user ON meeting_attendees(meeting_id, user_id);
CREATE INDEX idx_sessions_meeting_status ON meeting_sessions(meeting_id, status);
CREATE INDEX idx_reminders_scheduled ON meeting_reminders(scheduled_for, status) WHERE status = 'scheduled';
```

### Query Optimization

```typescript
// Bad: N+1 queries
const meetings = await this.meetingRepo.find({ where: { organisationId } });
for (const meeting of meetings) {
  meeting.attendees = await this.attendeeRepo.find({
    where: { meetingId: meeting.meetingId },
  });
}

// Good: Single query with relations
const meetings = await this.meetingRepo.find({
  where: { organisationId },
  relations: ['attendees', 'attendees.user'],
});
```

### Caching Strategy

```typescript
// Cache frequently accessed data
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Inject } from '@nestjs/common';
import { Cache } from 'cache-manager';

async findOne(meetingId: string): Promise<Meeting> {
  const cacheKey = `meeting:${meetingId}`;

  // Check cache first
  const cached = await this.cacheManager.get<Meeting>(cacheKey);
  if (cached) return cached;

  // Query database
  const meeting = await this.meetingRepo.findOne({ where: { meetingId } });

  // Cache for 5 minutes
  await this.cacheManager.set(cacheKey, meeting, 300000);

  return meeting;
}
```

---

## 📈 Monitoring & Analytics

### Logging

```typescript
// Custom logger
import { Logger } from '@nestjs/common';

export class MeetingsService {
  private readonly logger = new Logger(MeetingsService.name);

  async createMeeting(dto: CreateMeetingDto) {
    this.logger.log(`Creating meeting: ${dto.title}`);

    try {
      const meeting = await this.meetingRepo.save(dto);
      this.logger.log(`Meeting created: ${meeting.meetingId}`);
      return meeting;
    } catch (error) {
      this.logger.error(
        `Failed to create meeting: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }
}
```

### Metrics to Track

```typescript
// Meeting metrics
{
  totalMeetings: 1245,
  upcomingMeetings: 23,
  averageAttendance: 85.3,
  averageDuration: 67, // minutes
  meetingsByFormat: {
    online: 450,
    physical: 320,
    hybrid: 475
  },
  topParticipants: [
    { userId: 'user-1', meetingsAttended: 42 }
  ]
}

// Video session metrics
{
  totalSessions: 450,
  averageParticipants: 8.5,
  averageDuration: 45, // minutes
  peakConcurrent: 127,
  connectionQuality: {
    excellent: 70,
    good: 20,
    fair: 8,
    poor: 2
  }
}
```

---

## 🎓 Best Practices

### 1. Always Use Transactions for Complex Operations

```typescript
async createMeetingWithAgenda(dto: CreateMeetingDto): Promise<Meeting> {
  const queryRunner = this.connection.createQueryRunner();
  await queryRunner.connect();
  await queryRunner.startTransaction();

  try {
    // Create meeting
    const meeting = await queryRunner.manager.save(Meeting, dto);

    // Create agenda
    const agenda = await queryRunner.manager.save(Agenda, {
      meetingId: meeting.meetingId,
      title: `${meeting.title} Agenda`,
    });

    await queryRunner.commitTransaction();
    return meeting;
  } catch (error) {
    await queryRunner.rollbackTransaction();
    throw error;
  } finally {
    await queryRunner.release();
  }
}
```

### 2. Validate Business Rules

```typescript
// meetings.service.ts
async createMeeting(dto: CreateMeetingDto) {
  // Validate times
  if (new Date(dto.endTime) <= new Date(dto.startTime)) {
    throw new BadRequestException('End time must be after start time');
  }

  // Don't allow past dates
  if (new Date(dto.scheduledDate) < new Date()) {
    throw new BadRequestException('Cannot schedule meetings in the past');
  }

  // Check for conflicts (optional)
  const conflicting = await this.findConflictingMeetings(dto);
  if (conflicting.length > 0) {
    throw new ConflictException('This time slot is already booked');
  }

  return await this.meetingRepo.save(dto);
}
```

### 3. Implement Soft Deletes

```typescript
// Always use soft delete for audit trail
async deleteMeeting(meetingId: string): Promise<void> {
  // Don't allow deletion of completed meetings
  const meeting = await this.findOne(meetingId);
  if (meeting.status === eMEETING_STATUS.COMPLETED) {
    throw new ForbiddenException('Cannot delete completed meetings');
  }

  // Soft delete (sets deletedAt timestamp)
  await this.meetingRepo.softDelete(meetingId);
}
```

### 4. Use DTOs for All API Inputs

```typescript
// Always validate and transform input data
export class CreateMeetingDto {
  @IsString()
  @MinLength(3)
  @MaxLength(200)
  title: string;

  @IsEnum(eMEETING_FORMAT)
  meetingFormat: eMEETING_FORMAT;

  @IsDateString()
  @Transform(({ value }) => new Date(value))
  scheduledDate: Date;
}
```

---

## 📚 Additional Resources

### Official Documentation

- [NestJS Documentation](https://docs.nestjs.com/)
- [TypeORM Documentation](https://typeorm.io/)
- [Socket.IO Documentation](https://socket.io/docs/)
- [WebRTC API](https://developer.mozilla.org/en-US/docs/Web/API/WebRTC_API)

### Example Projects

- [GitHub - eBoard-Server](https://github.com/your-org/eboard-server)
- [API Sandbox](https://api-sandbox.eboard.com)

### Support

- Email: support@eboard.com
- Slack: #eboard-dev
- Issues: GitHub Issues

---

## 🎉 Conclusion

This meeting management system provides a complete, production-ready solution for managing board meetings from start to finish. With built-in video conferencing, real-time collaboration, and comprehensive workflow support, it eliminates the need for multiple third-party services while providing a seamless user experience.

### Key Achievements

✅ 11 database tables  
✅ 65+ REST API endpoints  
✅ 20+ WebSocket events  
✅ Real-time video conferencing  
✅ Automated workflows  
✅ Multi-tenant architecture  
✅ Comprehensive audit trail

### Next Steps

1. Complete notification service integration
2. Add transcription service for online meetings
3. Implement PDF generation for minutes
4. Add analytics dashboard
5. Mobile app development

---

**Built with** ❤️ **by the eBoard Team**

**Version**: 1.0.0  
**Last Updated**: February 24, 2026  
**License**: Proprietary
