# E-Board MIS — Backend Development Guide

## 📋 Table of Contents

1. [Overview](#overview)
2. [Technology Stack](#technology-stack)
3. [Project Structure](#project-structure)
4. [Setup Instructions](#setup-instructions)
5. [Database Schema & Enums](#database-schema--enums)
6. [API Architecture](#api-architecture)
7. [Authentication & Authorization](#authentication--authorization)
8. [API Endpoints](#api-endpoints)
   - [Authentication](#1-authentication-controller--auth)
   - [Users](#2-users-controller--user)
   - [Organisations](#3-organisations-controller--organisations)
   - [Meetings](#4-meetings-controller--meetings)
   - [Meeting Sessions](#5-meeting-sessions-controller--meetings)
   - [Transcriptions](#6-transcriptions-controller--transcriptions)
   - [Agendas](#7-agenda-controller--agendas)
   - [Minutes](#8-minutes-controller--minutes)
   - [Documents](#9-documents-controller--documents)
   - [Polls](#10-polls-controller--polls)
   - [Tasks](#11-tasks-controller--tasks)
   - [Announcements](#12-announcements-controller--announcements)
   - [Notifications](#13-notifications-controller--notifications)
   - [Custom Roles](#14-custom-roles-controller--custom-roles)
   - [Settings](#15-settings-controller--settings)
   - [Admin](#16-admin-controller--admin)
   - [Overview / Dashboard](#17-overview-controller--overview)
   - [Audit (Disabled)](#18-audit-controller--audit-disabled)
9. [Validation & Error Handling](#validation--error-handling)
10. [Testing](#testing)
11. [Best Practices](#best-practices)

---

## 🎯 Overview

The E-Board MIS backend is built with **NestJS**, a progressive Node.js framework that provides a robust architecture for building scalable server-side applications. It uses TypeScript, follows SOLID principles, and implements a modular, testable architecture.

### Key Features

- **RESTful API** — all routes served under the root path (no `/api/v1` prefix)
- **JWT-based authentication** with access + refresh token flow
- **Role-based access control (RBAC)** with four system roles and custom role support
- **PostgreSQL database** with TypeORM
- **Swagger / OpenAPI** documentation
- **Comprehensive validation** with class-validator and class-transformer
- **Global error handling** via HTTP exception filter
- **Rate limiting** via `@nestjs/throttler`
- **File upload support** (local storage via `StorageService`)
- **Real-time notifications** with WebSockets
- **Video conferencing sessions** with recording and transcription
- **AI-powered transcription and summarisation**

---

## 🛠️ Technology Stack

| Technology        | Version | Purpose                   |
| ----------------- | ------- | ------------------------- |
| NestJS            | 10.x    | Backend framework         |
| TypeScript        | 5.x     | Programming language      |
| Node.js           | 18.x+   | Runtime environment       |
| PostgreSQL        | 15.x    | Primary database          |
| TypeORM           | 5.x     | ORM and database toolkit  |
| Passport          | 0.7.x   | Authentication middleware |
| JWT               | 9.x     | Token generation          |
| class-validator   | 0.14.x  | DTO validation            |
| class-transformer | 0.5.x   | Object transformation     |
| bcrypt            | 5.x     | Password hashing          |
| Swagger           | 7.x     | API documentation         |
| @nestjs/throttler | 5.x     | Rate limiting             |
| Jest              | 29.x    | Testing framework         |

---

## 📁 Project Structure

```
server/
├── src/
│   ├── main.ts                          # Application entry point
│   ├── app.module.ts                    # Root module (global guards registered here)
│   ├── app.controller.ts               # Health-check / keep-alive
│   ├── http-exception.filter.ts        # Global exception filter
│   ├── logger.middleware.ts            # Request logging
│   │
│   ├── common/                          # Shared utilities
│   │   ├── enums/                       # Application-wide enums
│   │   │   ├── role.enums.ts            # eROLE, RoleType
│   │   │   ├── status.enum.ts           # UserStatus, OrgStatus
│   │   │   ├── meeting.enum.ts          # Meeting, session, agenda, minutes enums
│   │   │   ├── poll-status.enum.ts      # PollStatus
│   │   │   ├── task-status.enum.ts      # TaskStatus
│   │   │   ├── task-priority.enum.ts    # TaskPriority
│   │   │   ├── document-access-level.enum.ts
│   │   │   ├── budget-status.enum.ts    # BudgetStatus
│   │   │   ├── expense-status.enum.ts   # ExpenseStatus
│   │   │   ├── announcement-audience.enum.ts
│   │   │   ├── notification-category.enum.ts
│   │   │   ├── notification-priority.enum.ts
│   │   │   └── storage-directory.enum.ts
│   │   ├── filters/                     # Exception filters
│   │   ├── helper/                      # Utility helpers
│   │   ├── interceptors/               # Response interceptors
│   │   ├── interfaces/                 # Shared interfaces
│   │   ├── pipe/                       # Custom pipes (ParseJsonPipe, etc.)
│   │   ├── types/                      # Shared types
│   │   └── utils/                      # Keep-alive, misc utilities
│   │
│   ├── config/
│   │   └── database/                   # TypeORM database config & module
│   │
│   ├── modules/                         # Feature modules
│   │   ├── auth/                        # Authentication (JWT, refresh tokens)
│   │   ├── users/                       # User management
│   │   ├── organisations/              # Organisation management
│   │   ├── meetings/                   # Meetings, sessions, recordings, transcriptions
│   │   ├── agenda/                     # Agenda management (separate module)
│   │   ├── minutes/                    # Minutes management (separate module)
│   │   ├── documents/                  # Document upload & management
│   │   ├── polls/                      # Polls / voting
│   │   ├── tasks/                      # Task management
│   │   ├── announcements/             # Announcements
│   │   ├── notifications/             # Notification system
│   │   ├── custom-roles/              # Custom role management
│   │   ├── settings/                  # Organisation settings
│   │   ├── admin/                     # Super-admin operations
│   │   ├── audit/                     # Audit trail (currently disabled)
│   │   └── overview/                  # Dashboard analytics & finance
│   │
│   └── storage/
│       └── storage.service.ts          # File storage service
│
├── test/                               # E2E tests
├── uploads/                            # Local upload directory
├── interface/                          # Shared interface definitions
├── nest-cli.json
├── tsconfig.json
├── tsconfig.build.json
└── package.json
```

---

## 🚀 Setup Instructions

### Prerequisites

- Node.js v18+ installed
- PostgreSQL v15+ installed and running
- pnpm package manager (preferred)

### Step-by-Step Setup

#### 1. Install Dependencies

```bash
cd server
pnpm install
```

#### 2. Setup Environment Variables

Create a `.env` file in the `server/` directory:

```env
# Application
NODE_ENV=development
PORT=3000

# Database
DATABASE_URL="postgresql://postgres:password@localhost:5432/eboard_db?schema=public"

# JWT
JWT_SECRET=your-super-secret-jwt-key-min-32-characters-long
JWT_EXPIRES_IN=15m
REFRESH_TOKEN_SECRET=your-refresh-token-secret-min-32-characters
REFRESH_TOKEN_EXPIRES_IN=7d

# CORS
CORS_ORIGIN=http://localhost:5173

# File Upload
MAX_FILE_SIZE=10485760
UPLOAD_DIR=./uploads

# Email
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=
SMTP_PASSWORD=

# Frontend
FRONTEND_URL=http://localhost:5173
```

#### 3. Run Database Migrations

```bash
# Generate a migration
npx typeorm migration:generate -d src/config/database/data-source.ts ./src/migration/Init

# Run migrations
npx typeorm migration:run -d src/config/database/data-source.ts
```

#### 4. Start Development Server

```bash
# Development mode with hot-reload
pnpm run start:dev

# Production mode
pnpm run build
pnpm run start:prod
```

Server will be available at: `http://localhost:3000`
Swagger API Docs: `http://localhost:3000/api/docs`

---

## 📊 Database Schema & Enums

### System Roles (`eROLE`)

| Role           | Value         | Description                               |
| -------------- | ------------- | ----------------------------------------- |
| `SUPER_ADMIN`  | `superAdmin`  | Platform-level administrator              |
| `ORG_ADMIN`    | `OrgAdmin`    | Organisation-level administrator          |
| `BOARD_MEMBER` | `BoardMember` | Standard board member                     |
| `SECRETARY`    | `secretary`   | Meeting secretary with special privileges |

### Role Types (`RoleType`)

| Type     | Value    | Description                      |
| -------- | -------- | -------------------------------- |
| `SYSTEM` | `system` | Built-in system role             |
| `CUSTOM` | `custom` | User-defined organisational role |

### User Status (`UserStatus`)

| Status        | Value         |
| ------------- | ------------- |
| `ACTIVE`      | `active`      |
| `PENDING`     | `pending`     |
| `SUSPENDED`   | `suspended`   |
| `INVITED`     | `invited`     |
| `DEACTIVATED` | `deactivated` |

### Organisation Status (`OrgStatus`)

| Status      | Value       |
| ----------- | ----------- |
| `PENDING`   | `pending`   |
| `APPROVED`  | `approved`  |
| `REJECTED`  | `rejected`  |
| `SUSPENDED` | `suspended` |

### Meeting Enums

| Enum                      | Values                                                                            |
| ------------------------- | --------------------------------------------------------------------------------- |
| `eMEETING_FORMAT`         | `online`, `physical`, `hybrid`                                                    |
| `eMEETING_STATUS`         | `scheduled`, `inProgress`, `completed`, `cancelled`                               |
| `eMEETING_TYPE`           | `regular`, `special`, `emergency`, `annual`                                       |
| `eMEETING_PRIORITY`       | `low`, `medium`, `high`                                                           |
| `eFREQUENCY`              | `once`, `weekly`, `monthly`, `yearly`, `custom`                                   |
| `eATTENDANCE_STATUS`      | `invited`, `accepted`, `declined`, `tentative`, `attended`, `absent`, `checkedIn` |
| `eMEETING_SESSION_STATUS` | `waiting`, `active`, `paused`, `ended`                                            |
| `ePARTICIPANT_STATUS`     | `joining`, `connected`, `disconnected`, `left`                                    |
| `eMEDIA_TYPE`             | `audio`, `video`, `screen`                                                        |
| `eRECORDING_STATUS`       | `pending`, `recording`, `processing`, `completed`, `failed`                       |
| `eTRANSCRIPT_STATUS`      | `pending`, `transcribing`, `completed`, `processing`, `failed`                    |
| `eMINUTES_STATUS`         | `draft`, `in_progress`, `review`, `approved`, `published`                         |
| `eAGENDA_STATUS`          | `draft`, `published`, `in_progress`, `completed`                                  |
| `eAGENDA_ITEM_TYPE`       | `discussion`, `decision`, `information`, `action`, `presentation`, `vote`         |
| `eREMINDER_TYPE`          | `email`, `in_app`, `whatsapp`, `sms`                                              |
| `eREMINDER_STATUS`        | `scheduled`, `sent`, `failed`, `cancelled`                                        |
| `eNOTE_TYPE`              | `general`, `decision`, `action_item`, `discussion`, `vote`                        |
| `eCHECK_IN_METHOD`        | `qr_code`, `pin`, `manual`, `auto`                                                |

### Other Enums

| Enum                   | Values                                                                   |
| ---------------------- | ------------------------------------------------------------------------ |
| `PollStatus`           | `DRAFT`, `ACTIVE`, `CLOSED`                                              |
| `TaskStatus`           | `TODO`, `IN_PROGRESS`, `REVIEW`, `COMPLETED`, `CANCELLED`                |
| `TaskPriority`         | `LOW`, `MEDIUM`, `HIGH`, `URGENT`                                        |
| `DocumentAccessLevel`  | `VIEWER`, `EDITOR`, `ADMIN`, `OWNER`                                     |
| `BudgetStatus`         | `ACTIVE`, `CLOSED`, `DRAFT`, `ARCHIVED`                                  |
| `ExpenseStatus`        | `PENDING`, `APPROVED`, `REJECTED`, `PAID`                                |
| `AudienceType`         | `ALL`, `BOARD_ONLY`, `ADMIN_ONLY`, `SPECIFIC`                            |
| `NotificationCategory` | `MEETING`, `VOTING`, `DOCUMENT`, `FINANCIAL`, `SYSTEM`, `ANNOUNCEMENT`   |
| `NotificationPriority` | `LOW`, `NORMAL`, `HIGH`, `URGENT`                                        |
| `StorageDirectory`     | `documents`, `avatars`, `notifications`, `logo`, `recordings`, `minutes` |

### Key Database Relationships

- **User** ↔ **Organisation**: Many-to-One
- **Organisation** ↔ **Meeting**: One-to-Many
- **User** ↔ **Meeting**: One-to-Many (creator)
- **Meeting** ↔ **Agenda**: One-to-Many
- **Agenda** ↔ **AgendaItem**: One-to-Many
- **Meeting** ↔ **Minutes**: One-to-Many
- **Minutes** ↔ **MinuteItem**: One-to-Many
- **Meeting** ↔ **MeetingAttendee**: One-to-Many
- **Meeting** ↔ **MeetingSession**: One-to-Many
- **MeetingSession** ↔ **Recording**: One-to-Many
- **Recording** ↔ **Transcription**: One-to-Many
- **Meeting** ↔ **Reminder**: One-to-Many
- **Meeting** ↔ **Document**: Many-to-Many
- **User** ↔ **Notification**: One-to-Many
- **Organisation** ↔ **Poll**: One-to-Many
- **Poll** ↔ **Vote**: One-to-Many
- **Organisation** ↔ **Task**: One-to-Many
- **Organisation** ↔ **Announcement**: One-to-Many
- **Organisation** ↔ **CustomRole**: One-to-Many
- **Organisation** ↔ **Setting**: One-to-One

---

## 🏗️ API Architecture

### Global Guards

Both guards are registered globally in `app.module.ts` via `APP_GUARD`:

| Guard            | Purpose                                                                      |
| ---------------- | ---------------------------------------------------------------------------- |
| **`AtGuard`**    | JWT access-token authentication — applies to every endpoint by default       |
| **`RolesGuard`** | RBAC enforcement — reads `@Roles()` metadata and rejects unauthorised access |

> **Production rule**: Every authenticated endpoint **must** have an explicit `@Roles()` decorator. Endpoints decorated with `@Public()` bypass `AtGuard` (no authentication required) — these should be limited to auth flows only (login, register, password reset, account activation).

### Rate Limiting (Throttler)

| Profile  | TTL       | Limit   | Usage                        |
| -------- | --------- | ------- | ---------------------------- |
| `long`   | 180 000ms | 100 req | General endpoints            |
| `medium` | 100 000ms | 20 req  | Moderate-frequency endpoints |
| `short`  | 60 000ms  | 3 req   | Forgot-password endpoints    |
| `auth`   | 60 000ms  | 5 req   | Login endpoints              |

### Module Structure

Each feature module follows this structure:

```
module/
├── dto/                    # Data Transfer Objects
│   ├── create-*.dto.ts
│   ├── update-*.dto.ts
│   └── *.dto.ts
├── entities/               # TypeORM entity classes
├── *.controller.ts        # HTTP request handlers
├── *.service.ts           # Business logic
├── *.module.ts            # Module definition
└── *.service.spec.ts      # Service tests (optional)
```

---

## 🔐 Authentication & Authorization

### Auth Flow

1. **Registration**: Org Admin registers via `POST /auth/register/org-admin` (public)
2. **Login**: Three separate login endpoints for normal users, org admins, and super admins
3. **Tokens**: Login returns `accessToken` + `refreshToken`
4. **Refresh**: Use `POST /auth/refresh-tokens` with a valid refresh token (guarded by `RtGuard`)
5. **Protected routes**: Include `Authorization: Bearer <accessToken>` header
6. **Role checks**: `RolesGuard` verifies the user's role matches `@Roles()` decorator

### Production Role Matrix

The table below defines which roles have access to each functional area. Every authenticated endpoint in the system maps to one of these access patterns.

| Capability                                    | `SUPER_ADMIN` | `ORG_ADMIN` | `SECRETARY` | `BOARD_MEMBER` |
| --------------------------------------------- | :-----------: | :---------: | :---------: | :------------: |
| **Platform Administration**                   |               |             |             |                |
| Manage / approve / delete all organisations   |      ✅       |     ❌      |     ❌      |       ❌       |
| Create super admin accounts                   |      ✅       |     ❌      |     ❌      |       ❌       |
| View all users across platform                |      ✅       |     ❌      |     ❌      |       ❌       |
| View all organisation settings                |      ✅       |     ❌      |     ❌      |       ❌       |
| View audit logs (when enabled)                |      ✅       |     ❌      |     ❌      |       ❌       |
| **Organisation Administration**               |               |             |             |                |
| Register new organisation                     |      ❌       |     ✅      |     ❌      |       ❌       |
| Update own organisation details               |      ✅       |     ✅      |     ❌      |       ❌       |
| Create / manage / delete users                |      ✅       |     ✅      |     ❌      |       ❌       |
| Assign system & custom roles                  |      ✅       |     ✅      |     ❌      |       ❌       |
| Toggle user active status                     |      ✅       |     ✅      |     ❌      |       ❌       |
| Create / manage custom roles                  |      ✅       |     ✅      |     ❌      |       ❌       |
| Update organisation settings                  |      ✅       |     ✅      |     ❌      |       ❌       |
| **Meeting Lifecycle**                         |               |             |             |                |
| Create / update / delete / cancel meetings    |      ❌       |     ✅      |     ✅      |       ❌       |
| Start / complete meetings                     |      ❌       |     ✅      |     ✅      |       ❌       |
| Manage attendees (add / remove)               |      ❌       |     ✅      |     ✅      |       ❌       |
| View meetings & attendee lists                |      ✅       |     ✅      |     ✅      |       ✅       |
| RSVP to meetings                              |      ❌       |     ✅      |     ✅      |       ✅       |
| View own meetings                             |      ✅       |     ✅      |     ✅      |       ✅       |
| **Meeting Sessions & Video**                  |               |             |             |                |
| Create / start / end sessions                 |      ❌       |     ✅      |     ✅      |       ❌       |
| Join / leave / update media                   |      ❌       |     ✅      |     ✅      |       ✅       |
| View session details & participants           |      ✅       |     ✅      |     ✅      |       ✅       |
| **Check-In & Attendance**                     |               |             |             |                |
| Generate check-in code                        |      ❌       |     ✅      |     ✅      |       ❌       |
| Self check-in                                 |      ❌       |     ✅      |     ✅      |       ✅       |
| Manual check-in / finalize attendance         |      ❌       |     ✅      |     ✅      |       ❌       |
| View check-in stats & attendees               |      ❌       |     ✅      |     ✅      |       ❌       |
| **Reminders**                                 |               |             |             |                |
| Create / delete reminders                     |      ❌       |     ✅      |     ✅      |       ❌       |
| View own reminders / mark read                |      ✅       |     ✅      |     ✅      |       ✅       |
| View reminder stats                           |      ❌       |     ✅      |     ✅      |       ❌       |
| **Recordings**                                |               |             |             |                |
| Start / stop recording                        |      ❌       |     ✅      |     ✅      |       ❌       |
| Upload recorded video                         |      ❌       |     ❌      |     ✅      |       ❌       |
| View recordings                               |      ✅       |     ✅      |     ✅      |       ✅       |
| Update / delete recordings                    |      ❌       |     ✅      |     ✅      |       ❌       |
| **Transcriptions**                            |               |             |             |                |
| Start transcription / generate summary        |      ❌       |     ❌      |     ✅      |       ❌       |
| View / export / search transcriptions         |      ✅       |     ✅      |     ✅      |       ✅       |
| Edit / delete transcriptions                  |      ❌       |     ❌      |     ✅      |       ❌       |
| **Agendas**                                   |               |             |             |                |
| Create / update / delete / publish agendas    |      ❌       |     ✅      |     ✅      |       ❌       |
| Manage agenda items (add / edit / reorder)    |      ❌       |     ✅      |     ✅      |       ❌       |
| Start / complete agenda items (live)          |      ❌       |     ✅      |     ✅      |       ❌       |
| View agendas & statistics                     |      ✅       |     ✅      |     ✅      |       ✅       |
| **Minutes**                                   |               |             |             |                |
| Create / update / manage minute items         |      ❌       |     ❌      |     ✅      |       ❌       |
| Delete minutes                                |      ❌       |     ✅      |     ✅      |       ❌       |
| Submit minutes for review                     |      ❌       |     ❌      |     ✅      |       ❌       |
| Approve / reject minutes                      |      ❌       |     ✅      |     ❌      |       ❌       |
| Publish approved minutes                      |      ❌       |     ✅      |     ✅      |       ❌       |
| View minutes                                  |      ✅       |     ✅      |     ✅      |       ✅       |
| **Documents**                                 |               |             |             |                |
| View / download documents                     |      ✅       |     ✅      |     ✅      |       ✅       |
| Upload documents                              |      ❌       |     ✅      |     ✅      |       ✅       |
| Update document metadata                      |      ❌       |     ✅      |     ✅      |       ❌       |
| Delete documents / bulk delete                |      ❌       |     ✅      |     ❌      |       ❌       |
| **Polls & Voting**                            |               |             |             |                |
| Create / update polls                         |      ❌       |     ✅      |     ✅      |       ❌       |
| Delete / bulk delete polls                    |      ❌       |     ✅      |     ❌      |       ❌       |
| View polls                                    |      ✅       |     ✅      |     ✅      |       ✅       |
| Cast vote                                     |      ❌       |     ✅      |     ✅      |       ✅       |
| **Tasks**                                     |               |             |             |                |
| Create tasks                                  |      ❌       |     ✅      |     ✅      |       ❌       |
| View tasks                                    |      ✅       |     ✅      |     ✅      |       ✅       |
| Update tasks (incl. assignee status updates)  |      ❌       |     ✅      |     ✅      |       ✅       |
| Delete / bulk delete tasks                    |      ❌       |     ✅      |     ❌      |       ❌       |
| **Announcements**                             |               |             |             |                |
| Create / update announcements                 |      ❌       |     ✅      |     ✅      |       ❌       |
| View announcements                            |      ✅       |     ✅      |     ✅      |       ✅       |
| Delete / bulk delete announcements            |      ❌       |     ✅      |     ❌      |       ❌       |
| **Notifications**                             |               |             |             |                |
| View own notifications                        |      ✅       |     ✅      |     ✅      |       ✅       |
| Create notifications (system-initiated)       |      ❌       |     ✅      |     ✅      |       ❌       |
| Update (mark read) / delete own notifications |      ✅       |     ✅      |     ✅      |       ✅       |
| Bulk delete own notifications                 |      ✅       |     ✅      |     ✅      |       ✅       |
| **Settings**                                  |               |             |             |                |
| Get own organisation settings                 |      ✅       |     ✅      |     ✅      |       ✅       |
| Get settings for any organisation             |      ✅       |     ✅      |     ❌      |       ❌       |
| Update organisation settings                  |      ✅       |     ✅      |     ❌      |       ❌       |
| **Dashboard Overview**                        |               |             |             |                |
| View finance overview                         |      ✅       |     ✅      |     ✅      |       ✅       |
| View analytics & trends                       |      ✅       |     ✅      |     ✅      |       ✅       |

---

## 📡 API Endpoints

> **Base URL**: `http://localhost:3000`
>
> **Auth legend**:
>
> - 🔓 **Public** — no authentication required (login, register, password-reset flows only)
> - 🛡️ **Role** — JWT required + specific roles enforced (listed in Roles column)
>
> **Role shorthand used in tables**:
>
> | Shorthand | Full Role      |
> | --------- | -------------- |
> | **SA**    | `SUPER_ADMIN`  |
> | **OA**    | `ORG_ADMIN`    |
> | **SE**    | `SECRETARY`    |
> | **BM**    | `BOARD_MEMBER` |

---

### 1. Authentication Controller — `/auth`

Self-service identity endpoints. Public endpoints are limited to unauthenticated flows (login, registration, password reset, account activation). All other endpoints require a valid access token and apply to the caller's own account regardless of role.

| #   | Method | Endpoint                            | Description                            | Auth | Roles          | Notes                                |
| --- | ------ | ----------------------------------- | -------------------------------------- | :--: | -------------- | ------------------------------------ |
| 1   | POST   | `/auth/introspect`                  | Verify token validity                  |  🛡️  | SA, OA, SE, BM | —                                    |
| 2   | POST   | `/auth/register/org-admin`          | Register new organisation admin        |  🔓  | —              | —                                    |
| 3   | POST   | `/auth/login`                       | Login (normal user / board member)     |  🔓  | —              | Throttle: 5 req/60s                  |
| 4   | POST   | `/auth/super-admin/login`           | Login (super admin)                    |  🔓  | —              | Throttle: 5 req/60s                  |
| 5   | POST   | `/auth/org-admin/login`             | Login (org admin)                      |  🔓  | —              | Throttle: 5 req/60s                  |
| 6   | GET    | `/auth/me`                          | Get current user profile               |  🛡️  | SA, OA, SE, BM | —                                    |
| 7   | PATCH  | `/auth/me`                          | Update own profile                     |  🛡️  | SA, OA, SE, BM | —                                    |
| 8   | POST   | `/auth/logout/:userId`              | Logout user                            |  🛡️  | SA, OA, SE, BM | —                                    |
| 9   | POST   | `/auth/refresh-tokens`              | Refresh JWT tokens                     |  🔓  | —              | Requires refresh token via `RtGuard` |
| 10  | POST   | `/auth/forgot-password`             | Forgot password (normal user)          |  🔓  | —              | Throttle: 3 req/60s                  |
| 11  | POST   | `/auth/forgot-password/super-admin` | Forgot password (super admin)          |  🔓  | —              | Throttle: 3 req/60s                  |
| 12  | POST   | `/auth/reset-password`              | Reset password with token              |  🔓  | —              | —                                    |
| 13  | POST   | `/auth/change-password`             | Change password (authenticated)        |  🛡️  | SA, OA, SE, BM | Uses `@GetUser('userId')`            |
| 14  | POST   | `/auth/activate-account`            | Activate account with invitation token |  🔓  | —              | —                                    |
| 15  | DELETE | `/auth/delete-account/:id`          | Delete user account                    |  🛡️  | SA, OA         | Admin-managed in production          |

---

### 2. Users Controller — `/user`

**Class-level guards**: `@UseGuards(AtGuard, RolesGuard)`

User management is an administrative function. Only `SUPER_ADMIN` and `ORG_ADMIN` can create, view, modify, or delete user accounts. Super admin creation is restricted to existing super admins in production.

| #   | Method | Endpoint                      | Description                        | Auth | Roles  | Notes                                      |
| --- | ------ | ----------------------------- | ---------------------------------- | :--: | ------ | ------------------------------------------ |
| 1   | POST   | `/user`                       | Create a new user                  |  🛡️  | OA, SA | Org admins create users in their org       |
| 2   | POST   | `/user/super-admin`           | Create super admin account         |  🛡️  | SA     | Production: restricted to existing SA only |
| 3   | GET    | `/user/:userId`               | Get single user by ID              |  🛡️  | OA, SA | `ParseUUIDPipe`                            |
| 4   | PATCH  | `/user/:userId/toggle-status` | Activate / deactivate user         |  🛡️  | OA, SA | —                                          |
| 5   | PATCH  | `/user/:userId/change-role`   | Change user's system role          |  🛡️  | SA, OA | —                                          |
| 6   | GET    | `/user/user`                  | List all users (platform-wide)     |  🛡️  | SA     | Production: restricted to platform admin   |
| 7   | GET    | `/user/organisation-users`    | Get users in caller's organisation |  🛡️  | OA, SA | Org-scoped user listing                    |
| 8   | PATCH  | `/user/:userId`               | Update user details                |  🛡️  | SA, OA | —                                          |
| 9   | POST   | `/user/:userId/assign-role`   | Assign system or custom role       |  🛡️  | OA, SA | —                                          |
| 10  | GET    | `/user/:userId/permissions`   | Get user's effective permissions   |  🛡️  | OA, SA | —                                          |
| 11  | DELETE | `/user/:userId`               | Delete user                        |  🛡️  | SA, OA | `ParseUUIDPipe`                            |

---

### 3. Organisations Controller — `/organisations`

**Class-level guards**: `@UseGuards(AtGuard, RolesGuard)` • `@ApiBearerAuth`

| #   | Method | Endpoint                  | Description                 | Auth | Roles  | Notes |
| --- | ------ | ------------------------- | --------------------------- | :--: | ------ | ----- |
| 1   | POST   | `/organisations/register` | Register a new organisation |  🛡️  | OA     | —     |
| 2   | GET    | `/organisations/pending`  | Get pending organisations   |  🛡️  | SA     | —     |
| 3   | GET    | `/organisations/:id`      | Get organisation by ID      |  🛡️  | SA     | —     |
| 4   | GET    | `/organisations`          | List all organisations      |  🛡️  | SA     | —     |
| 5   | PATCH  | `/organisations/:id`      | Update organisation         |  🛡️  | SA, OA | —     |
| 6   | DELETE | `/organisations/:id`      | Delete organisation         |  🛡️  | SA     | —     |

---

### 4. Meetings Controller — `/meetings`

**Class-level**: `@ApiBearerAuth` • `@UseGuards(AtGuard, RolesGuard)`

> ⚠️ **Note**: Several meeting endpoints are currently marked `@Public()` in the codebase for testing purposes. In production, **all** meeting endpoints must require authentication and enforce the roles specified below.

| #   | Method | Endpoint                                 | Description                 | Auth | Roles          | Notes                      |
| --- | ------ | ---------------------------------------- | --------------------------- | :--: | -------------- | -------------------------- |
| 1   | POST   | `/meetings`                              | Create a new meeting        |  🛡️  | OA, SE         | —                          |
| 2   | GET    | `/meetings`                              | List all meetings           |  🛡️  | SA, OA, SE, BM | Query: `?limit=&page=`     |
| 3   | GET    | `/meetings/:meetingId`                   | Get single meeting          |  🛡️  | SA, OA, SE, BM | —                          |
| 4   | POST   | `/meetings/:meetingId/cancel`            | Cancel a meeting            |  🛡️  | OA, SE         | —                          |
| 5   | POST   | `/meetings/:meetingId/start`             | Start a meeting             |  🛡️  | OA, SE         | —                          |
| 6   | POST   | `/meetings/:meetingId/complete`          | Complete a meeting          |  🛡️  | OA, SE         | —                          |
| 7   | PATCH  | `/meetings/:meetingId`                   | Update meeting              |  🛡️  | OA, SE         | —                          |
| 8   | DELETE | `/meetings/:meetingId`                   | Delete meeting              |  🛡️  | OA, SE         | —                          |
| 9   | POST   | `/meetings/:meetingId/attendee`          | Add attendees to meeting    |  🛡️  | OA, SE         | —                          |
| 10  | GET    | `/meetings/:meetingId/attendees`         | Get meeting attendees       |  🛡️  | SA, OA, SE, BM | `ParseUUIDPipe`            |
| 11  | GET    | `/meetings/:meetingId/attendee-stats`    | Get attendee statistics     |  🛡️  | OA, SE         | `ParseUUIDPipe`            |
| 12  | GET    | `/meetings/my-meetings`                  | Get current user's meetings |  🛡️  | SA, OA, SE, BM | Query: `?includeDeclined=` |
| 13  | PATCH  | `/meetings/:meetingId/rsvp`              | Update RSVP status          |  🛡️  | OA, SE, BM     | `ParseUUIDPipe`            |
| 14  | DELETE | `/meetings/:meetingId/attendees/:userId` | Remove attendee             |  🛡️  | OA, SE         | —                          |

---

### 5. Meeting Sessions Controller — `/meetings`

**Class-level**: `@ApiTags('Meeting Sessions')` • `@ApiBearerAuth` • `@UseGuards(AtGuard, RolesGuard)`

#### Session Management

| #   | Method | Endpoint                                     | Description                       | Auth | Roles          | Notes                      |
| --- | ------ | -------------------------------------------- | --------------------------------- | :--: | -------------- | -------------------------- |
| 1   | POST   | `/meetings/sessions`                         | Create session (start video call) |  🛡️  | OA, SE         | —                          |
| 2   | GET    | `/meetings/sessions/:sessionId`              | Get session details               |  🛡️  | SA, OA, SE, BM | —                          |
| 3   | GET    | `/meetings/:meetingId/session`               | Get active session for meeting    |  🛡️  | SA, OA, SE, BM | —                          |
| 4   | POST   | `/meetings/sessions/:sessionId/start`        | Start (activate) session          |  🛡️  | OA, SE         | —                          |
| 5   | POST   | `/meetings/sessions/:sessionId/end`          | End session                       |  🛡️  | OA, SE         | —                          |
| 6   | POST   | `/meetings/sessions/:sessionId/join`         | Join session as participant       |  🛡️  | OA, SE, BM     | Body: `{peerId, socketId}` |
| 7   | POST   | `/meetings/sessions/:sessionId/leave`        | Leave session                     |  🛡️  | OA, SE, BM     | —                          |
| 8   | GET    | `/meetings/sessions/:sessionId/participants` | Get session participants          |  🛡️  | SA, OA, SE, BM | —                          |
| 9   | PATCH  | `/meetings/sessions/:sessionId/participant`  | Update participant media state    |  🛡️  | OA, SE, BM     | —                          |

#### Check-In / Attendance

| #   | Method | Endpoint                                      | Description                | Auth | Roles      | Notes                  |
| --- | ------ | --------------------------------------------- | -------------------------- | :--: | ---------- | ---------------------- |
| 10  | POST   | `/meetings/:meetingId/generate-checkin-code`  | Generate check-in code     |  🛡️  | OA, SE     | —                      |
| 11  | POST   | `/meetings/check-in`                          | Self check-in to meeting   |  🛡️  | OA, SE, BM | —                      |
| 12  | POST   | `/meetings/:meetingId/manual-checkin/:userId` | Manual check-in for user   |  🛡️  | OA, SE     | Admin / secretary only |
| 13  | GET    | `/meetings/:meetingId/checkin-stats`          | Get check-in statistics    |  🛡️  | OA, SE     | —                      |
| 14  | GET    | `/meetings/:meetingId/checked-in-attendees`   | Get checked-in attendees   |  🛡️  | OA, SE     | —                      |
| 15  | POST   | `/meetings/:meetingId/finalize-attendance`    | Finalize attendance record |  🛡️  | OA, SE     | —                      |

#### Reminders

| #   | Method | Endpoint                                    | Description                 | Auth | Roles          | Notes                 |
| --- | ------ | ------------------------------------------- | --------------------------- | :--: | -------------- | --------------------- |
| 16  | POST   | `/meetings/reminders`                       | Create meeting reminders    |  🛡️  | OA, SE         | —                     |
| 17  | GET    | `/meetings/:meetingId/reminders`            | Get reminders for a meeting |  🛡️  | OA, SE         | —                     |
| 18  | GET    | `/meetings/reminders/my-reminders`          | Get user's own reminders    |  🛡️  | SA, OA, SE, BM | Query: `?unreadOnly=` |
| 19  | PATCH  | `/meetings/reminders/:reminderId/mark-read` | Mark reminder as read       |  🛡️  | SA, OA, SE, BM | —                     |
| 20  | DELETE | `/meetings/reminders/:reminderId`           | Cancel / delete reminder    |  🛡️  | OA, SE         | —                     |
| 21  | GET    | `/meetings/reminders/stats`                 | Get reminder statistics     |  🛡️  | OA, SE         | Query: `?meetingId=`  |

#### Recordings

| #   | Method | Endpoint                                         | Description                    | Auth | Roles          | Notes                          |
| --- | ------ | ------------------------------------------------ | ------------------------------ | :--: | -------------- | ------------------------------ |
| 22  | POST   | `/meetings/sessions/:sessionId/recordings/start` | Start recording                |  🛡️  | OA, SE         | —                              |
| 23  | POST   | `/meetings/recordings/:recordingId/stop`         | Stop recording                 |  🛡️  | OA, SE         | —                              |
| 24  | POST   | `/meetings/recordings/:recordingId/upload`       | Upload recorded video          |  🛡️  | SE             | Multipart file upload          |
| 25  | GET    | `/meetings/meetings/:meetingId/recordings`       | Get all recordings for meeting |  🛡️  | SA, OA, SE, BM | ⚠️ Doubled `/meetings/` prefix |
| 26  | GET    | `/meetings/recordings/:recordingId`              | Get recording details          |  🛡️  | SA, OA, SE, BM | —                              |
| 27  | PATCH  | `/meetings/recordings/:recordingId`              | Update recording metadata      |  🛡️  | OA, SE         | —                              |
| 28  | DELETE | `/meetings/recordings/:recordingId`              | Delete recording               |  🛡️  | OA, SE         | —                              |

---

### 6. Transcriptions Controller — `/transcriptions`

**Class-level**: `@ApiBearerAuth` • `@UseGuards(AtGuard, RolesGuard)`

Transcription management is primarily a Secretary function. Read-only access (viewing, exporting, searching) is available to all organisation members. In production, export and search endpoints must also require authentication — they should not be public.

| #   | Method | Endpoint                                                | Description                        | Auth | Roles          | Notes                                           |
| --- | ------ | ------------------------------------------------------- | ---------------------------------- | :--: | -------------- | ----------------------------------------------- |
| 1   | POST   | `/transcriptions/start/:recordingId`                    | Start transcription for recording  |  🛡️  | SE             | AI-powered                                      |
| 2   | POST   | `/transcriptions/summary/:transcriptionId`              | Generate AI summary                |  🛡️  | SE             | —                                               |
| 3   | GET    | `/transcriptions/:transcriptionId`                      | Get transcription by ID            |  🛡️  | SA, OA, SE, BM | —                                               |
| 4   | GET    | `/transcriptions/meeting/:meetingId`                    | Get all transcriptions for meeting |  🛡️  | SE             | —                                               |
| 5   | POST   | `/transcriptions/edit/:transcriptId/segment/:segmentId` | Edit transcript segment            |  🛡️  | SE             | —                                               |
| 6   | GET    | `/transcriptions/export/vtt/:transcriptId`              | Export as WebVTT                   |  🛡️  | SA, OA, SE, BM | Production: must require auth                   |
| 7   | GET    | `/transcriptions/export/srt/:transcriptId`              | Export as SRT                      |  🛡️  | SA, OA, SE, BM | Production: must require auth                   |
| 8   | GET    | `/transcriptions/export/json/:transcriptId`             | Export as JSON                     |  🛡️  | SA, OA, SE, BM | Production: must require auth                   |
| 9   | POST   | `/transcriptions/delete/:transcriptId`                  | Delete transcript                  |  🛡️  | SE             | Uses POST method (not DELETE)                   |
| 10  | GET    | `/transcriptions/search/:transcriptId`                  | Search within transcript           |  🛡️  | SA, OA, SE, BM | Production: must require auth; Query: `?query=` |

---

### 7. Agenda Controller — `/agendas`

**Class-level**: `@ApiTags('Agenda')` • `@ApiBearerAuth` • `@UseGuards(AtGuard, RolesGuard)`

Agenda creation and management is restricted to `ORG_ADMIN` and `SECRETARY`. All organisation members have read access.

| #   | Method | Endpoint                                    | Description                 | Auth | Roles          | Notes                          |
| --- | ------ | ------------------------------------------- | --------------------------- | :--: | -------------- | ------------------------------ |
| 1   | POST   | `/agendas`                                  | Create new agenda           |  🛡️  | OA, SE         | —                              |
| 2   | GET    | `/agendas`                                  | List all agendas            |  🛡️  | SA, OA, SE, BM | Query: `?page=&limit=&status=` |
| 3   | GET    | `/agendas/meeting/:meetingId`               | Get agenda by meeting       |  🛡️  | SA, OA, SE, BM | —                              |
| 4   | GET    | `/agendas/:agendaId`                        | Get agenda by ID            |  🛡️  | SA, OA, SE, BM | —                              |
| 5   | PATCH  | `/agendas/:agendaId`                        | Update agenda               |  🛡️  | OA, SE         | —                              |
| 6   | DELETE | `/agendas/:agendaId`                        | Delete agenda               |  🛡️  | OA, SE         | —                              |
| 7   | POST   | `/agendas/:agendaId/publish`                | Publish agenda              |  🛡️  | OA, SE         | —                              |
| 8   | POST   | `/agendas/:agendaId/items`                  | Add item to agenda          |  🛡️  | OA, SE         | —                              |
| 9   | PATCH  | `/agendas/:agendaId/items/:itemId`          | Update agenda item          |  🛡️  | OA, SE         | —                              |
| 10  | DELETE | `/agendas/:agendaId/items/:itemId`          | Delete agenda item          |  🛡️  | OA, SE         | —                              |
| 11  | POST   | `/agendas/:agendaId/items/reorder`          | Reorder agenda items        |  🛡️  | OA, SE         | —                              |
| 12  | POST   | `/agendas/:agendaId/items/:itemId/start`    | Start agenda item (live)    |  🛡️  | OA, SE         | —                              |
| 13  | POST   | `/agendas/:agendaId/items/:itemId/complete` | Complete agenda item (live) |  🛡️  | OA, SE         | —                              |
| 14  | GET    | `/agendas/:agendaId/stats`                  | Get agenda statistics       |  🛡️  | SA, OA, SE, BM | —                              |

---

### 8. Minutes Controller — `/minutes`

**Class-level**: `@ApiBearerAuth` • `@UseGuards(AtGuard, RolesGuard)`

Minutes management is primarily a `SECRETARY` responsibility. The `ORG_ADMIN` role is the approver in the review workflow. All members can view published minutes.

| #   | Method | Endpoint                            | Description               | Auth | Roles          | Notes                          |
| --- | ------ | ----------------------------------- | ------------------------- | :--: | -------------- | ------------------------------ |
| 1   | POST   | `/minutes`                          | Create minutes            |  🛡️  | SE             | —                              |
| 2   | GET    | `/minutes`                          | List all minutes          |  🛡️  | SA, OA, SE, BM | Query: `?page=&limit=&status=` |
| 3   | GET    | `/minutes/meeting/:meetingId`       | Get minutes by meeting    |  🛡️  | SA, OA, SE, BM | —                              |
| 4   | GET    | `/minutes/:minutesId`               | Get minutes by ID         |  🛡️  | SA, OA, SE, BM | —                              |
| 5   | PATCH  | `/minutes/:minutesId`               | Update minutes            |  🛡️  | SE             | —                              |
| 6   | DELETE | `/minutes/:minutesId`               | Delete minutes            |  🛡️  | OA, SE         | —                              |
| 7   | POST   | `/minutes/:minutesId/items`         | Add minute item           |  🛡️  | SE             | —                              |
| 8   | PATCH  | `/minutes/:minutesId/items/:itemId` | Update minute item        |  🛡️  | SE             | —                              |
| 9   | DELETE | `/minutes/:minutesId/items/:itemId` | Delete minute item        |  🛡️  | SE             | —                              |
| 10  | POST   | `/minutes/:minutesId/items/reorder` | Reorder minute items      |  🛡️  | SE             | —                              |
| 11  | POST   | `/minutes/:minutesId/submit-review` | Submit minutes for review |  🛡️  | SE             | Workflow: draft → review       |
| 12  | POST   | `/minutes/:minutesId/approve`       | Approve or reject minutes |  🛡️  | OA             | Body: `ApproveMinutesDto`      |
| 13  | POST   | `/minutes/:minutesId/publish`       | Publish approved minutes  |  🛡️  | OA, SE         | Workflow: approved → published |

---

### 9. Documents Controller — `/documents`

**Class-level**: `@ApiTags('Documents')` • `@ApiBearerAuth` • `@UseGuards(AtGuard, RolesGuard)`

All organisation members can view and upload documents. Administrative actions (update metadata, delete) are restricted to `ORG_ADMIN` and `SECRETARY`.

| #   | Method | Endpoint                 | Description                   | Auth | Roles          | Notes                                  |
| --- | ------ | ------------------------ | ----------------------------- | :--: | -------------- | -------------------------------------- |
| 1   | GET    | `/documents/get-all`     | Get all documents (paginated) |  🛡️  | SA, OA, SE, BM | Query: `?query=&level=&page=`          |
| 2   | POST   | `/documents/create`      | Upload / create document      |  🛡️  | OA, SE, BM     | Multipart file upload; `ParseJsonPipe` |
| 3   | GET    | `/documents/:id`         | Get document by ID            |  🛡️  | SA, OA, SE, BM | `ParseUUIDPipe`                        |
| 4   | PATCH  | `/documents/update/:id`  | Update document metadata/file |  🛡️  | OA, SE         | Multipart file upload                  |
| 5   | DELETE | `/documents/delete/:id`  | Delete document               |  🛡️  | OA             | `ParseUUIDPipe`                        |
| 6   | POST   | `/documents/bulk-delete` | Delete multiple documents     |  🛡️  | OA             | `HttpCode(200)`; Body: `BulkDeleteDto` |

---

### 10. Polls Controller — `/polls`

**Class-level**: `@ApiTags('Polls')` • `@ApiBearerAuth` • `@UseGuards(AtGuard, RolesGuard)`

Polls are created by `ORG_ADMIN` or `SECRETARY`. All organisation members can view polls and cast votes. Deletion is an admin-only action.

| #   | Method | Endpoint             | Description               | Auth | Roles          | Notes                          |
| --- | ------ | -------------------- | ------------------------- | :--: | -------------- | ------------------------------ |
| 1   | GET    | `/polls/get-all`     | Get all polls (paginated) |  🛡️  | SA, OA, SE, BM | Query: `?query=&status=&page=` |
| 2   | POST   | `/polls/create`      | Create a new poll         |  🛡️  | OA, SE         | —                              |
| 3   | GET    | `/polls/:id`         | Get poll by ID            |  🛡️  | SA, OA, SE, BM | `ParseUUIDPipe`                |
| 4   | PATCH  | `/polls/update/:id`  | Update a poll             |  🛡️  | OA, SE         | `ParseUUIDPipe`                |
| 5   | DELETE | `/polls/delete/:id`  | Delete a poll             |  🛡️  | OA             | `ParseUUIDPipe`                |
| 6   | POST   | `/polls/bulk-delete` | Delete multiple polls     |  🛡️  | OA             | `HttpCode(200)`                |
| 7   | POST   | `/polls/vote`        | Cast a vote on a poll     |  🛡️  | OA, SE, BM     | Body: `VoteDto`                |

---

### 11. Tasks Controller — `/tasks`

**Class-level**: `@ApiTags('Tasks')` • `@ApiBearerAuth` • `@UseGuards(AtGuard, RolesGuard)`

Tasks are created by `ORG_ADMIN` or `SECRETARY`. Board members can view tasks and update their assigned tasks (e.g. status changes). Deletion is an admin-only action.

| #   | Method | Endpoint             | Description               | Auth | Roles          | Notes                          |
| --- | ------ | -------------------- | ------------------------- | :--: | -------------- | ------------------------------ |
| 1   | GET    | `/tasks/get-all`     | Get all tasks (paginated) |  🛡️  | SA, OA, SE, BM | Query: `?query=&status=&page=` |
| 2   | POST   | `/tasks/create`      | Create a new task         |  🛡️  | OA, SE         | —                              |
| 3   | GET    | `/tasks/:id`         | Get task by ID            |  🛡️  | SA, OA, SE, BM | `ParseUUIDPipe`                |
| 4   | PATCH  | `/tasks/update/:id`  | Update a task             |  🛡️  | OA, SE, BM     | `ParseUUIDPipe`; BM: own tasks |
| 5   | DELETE | `/tasks/delete/:id`  | Delete a task             |  🛡️  | OA             | `ParseUUIDPipe`                |
| 6   | POST   | `/tasks/bulk-delete` | Delete multiple tasks     |  🛡️  | OA             | `HttpCode(200)`                |

---

### 12. Announcements Controller — `/announcements`

**Class-level**: `@ApiTags('Announcements')` • `@ApiBearerAuth` • `@UseGuards(AtGuard, RolesGuard)`

Announcements are created by `ORG_ADMIN` or `SECRETARY`. All organisation members can view them. Deletion is an admin-only action.

| #   | Method | Endpoint                     | Description                       | Auth | Roles          | Notes                            |
| --- | ------ | ---------------------------- | --------------------------------- | :--: | -------------- | -------------------------------- |
| 1   | GET    | `/announcements/get-all`     | Get all announcements (paginated) |  🛡️  | SA, OA, SE, BM | Query: `?query=&category=&page=` |
| 2   | POST   | `/announcements/create`      | Create an announcement            |  🛡️  | OA, SE         | —                                |
| 3   | GET    | `/announcements/:id`         | Get announcement by ID            |  🛡️  | SA, OA, SE, BM | `ParseUUIDPipe`                  |
| 4   | PATCH  | `/announcements/update/:id`  | Update an announcement            |  🛡️  | OA, SE         | `ParseUUIDPipe`                  |
| 5   | DELETE | `/announcements/delete/:id`  | Delete an announcement            |  🛡️  | OA             | `ParseUUIDPipe`                  |
| 6   | POST   | `/announcements/bulk-delete` | Delete multiple announcements     |  🛡️  | OA             | `HttpCode(200)`                  |

---

### 13. Notifications Controller — `/notifications`

**Class-level**: `@ApiTags('Notifications')` • `@ApiBearerAuth` • `@UseGuards(AtGuard, RolesGuard)`

All users can view, update (mark read), and delete their own notifications. Creating notifications (system-initiated) is restricted to `ORG_ADMIN` and `SECRETARY`.

| #   | Method | Endpoint                     | Description                       | Auth | Roles          | Notes                            |
| --- | ------ | ---------------------------- | --------------------------------- | :--: | -------------- | -------------------------------- |
| 1   | GET    | `/notifications/get-all`     | Get own notifications (paginated) |  🛡️  | SA, OA, SE, BM | Query: `?query=&category=&page=` |
| 2   | POST   | `/notifications/create`      | Create a notification             |  🛡️  | OA, SE         | System-initiated notifications   |
| 3   | GET    | `/notifications/:id`         | Get notification by ID            |  🛡️  | SA, OA, SE, BM | `ParseUUIDPipe`                  |
| 4   | PATCH  | `/notifications/update/:id`  | Update notification (mark read)   |  🛡️  | SA, OA, SE, BM | `ParseUUIDPipe`                  |
| 5   | DELETE | `/notifications/delete/:id`  | Delete own notification           |  🛡️  | SA, OA, SE, BM | `ParseUUIDPipe`                  |
| 6   | POST   | `/notifications/bulk-delete` | Delete multiple own notifications |  🛡️  | SA, OA, SE, BM | `HttpCode(200)`                  |

---

### 14. Custom Roles Controller — `/custom-roles`

**Class-level**: `@ApiBearerAuth` • `@UseGuards(AtGuard, RolesGuard)`

Custom role management is an administrative function. Only `ORG_ADMIN` and `SUPER_ADMIN` can create, modify, or delete custom roles.

| #   | Method | Endpoint                              | Description                    | Auth | Roles  | Notes              |
| --- | ------ | ------------------------------------- | ------------------------------ | :--: | ------ | ------------------ |
| 1   | POST   | `/custom-roles/custom-role`           | Create a custom role           |  🛡️  | OA, SA | —                  |
| 2   | GET    | `/custom-roles`                       | Get all roles for organisation |  🛡️  | OA, SA | —                  |
| 3   | GET    | `/custom-roles/:roleId`               | Get role by ID                 |  🛡️  | OA, SA | `ParseUUIDPipe`    |
| 4   | PATCH  | `/custom-roles/:roleId`               | Update custom role             |  🛡️  | OA, SA | `ParseUUIDPipe`    |
| 5   | DELETE | `/custom-roles/:roleId`               | Delete custom role             |  🛡️  | OA, SA | `ParseUUIDPipe`    |
| 6   | PATCH  | `/custom-roles/:roleId/toggle-status` | Toggle role active status      |  🛡️  | OA, SA | Body: `{isActive}` |

---

### 15. Settings Controller — `/settings`

**Class-level**: `@ApiTags('Settings')` • `@ApiBearerAuth` • `@UseGuards(AtGuard, RolesGuard)`

All organisation members can view their own organisation's settings. Modifying settings and cross-org access is restricted to administrators.

| #   | Method | Endpoint                              | Description                       | Auth | Roles          | Notes                                  |
| --- | ------ | ------------------------------------- | --------------------------------- | :--: | -------------- | -------------------------------------- |
| 1   | GET    | `/settings/organizations/get-all`     | Get all organisation settings     |  🛡️  | SA             | Platform-wide settings view            |
| 2   | GET    | `/settings/organizations/get-default` | Get own org settings (from token) |  🛡️  | SA, OA, SE, BM | Uses `RequestWithUser`                 |
| 3   | GET    | `/settings/organizations/:id`         | Get settings for specific org     |  🛡️  | SA, OA         | `ParseUUIDPipe`                        |
| 4   | PATCH  | `/settings/organizations/update`      | Update organisation settings      |  🛡️  | SA, OA         | Multipart file upload; `ParseJsonPipe` |

---

### 16. Admin Controller — `/admin`

**Class-level**: `@ApiBearerAuth` • `@Roles(SUPER_ADMIN)` • `@UseGuards(RolesGuard, AtGuard)`

| #   | Method | Endpoint                           | Description                       | Auth | Roles | Notes                          |
| --- | ------ | ---------------------------------- | --------------------------------- | :--: | ----- | ------------------------------ |
| 1   | PATCH  | `/admin/organisations/:id/approve` | Approve or reject an organisation |  🛡️  | SA    | Body: `ApproveOrganisationDto` |

---

### 17. Overview Controller — `/overview`

**Class-level**: `@ApiTags('Overview')` • `@ApiBearerAuth` • `@UseGuards(AtGuard, RolesGuard)`

Dashboard data scoped to the caller's organisation.

| #   | Method | Endpoint              | Description                          | Auth | Roles          | Notes                  |
| --- | ------ | --------------------- | ------------------------------------ | :--: | -------------- | ---------------------- |
| 1   | GET    | `/overview/finance`   | Get financial overview & budget data |  🛡️  | SA, OA, SE, BM | Uses `RequestWithUser` |
| 2   | GET    | `/overview/analytics` | Get dashboard statistics & trends    |  🛡️  | SA, OA, SE, BM | Uses `RequestWithUser` |

---

### 18. Audit Controller — `/audit` (DISABLED)

> ⚠️ **The audit module is currently commented out** in both `app.module.ts` and the controller itself. These endpoints are **not active**. When re-enabled, they should be restricted to `SUPER_ADMIN`.

| #   | Method | Endpoint                     | Description                    | Auth | Roles | Notes        |
| --- | ------ | ---------------------------- | ------------------------------ | :--: | ----- | ------------ |
| —   | GET    | `/audit/user/:userId`        | Get audit logs by user         |  🛡️  | SA    | **Disabled** |
| —   | GET    | `/audit/organisation/:organisationId` | Get audit logs by organisation |  🛡️  | SA    | **Disabled** |
| —   | GET    | `/audit/event-type/:type`    | Get audit logs by event type   |  🛡️  | SA    | **Disabled** |
| —   | GET    | `/audit/failures`            | Get failed audit events        |  🛡️  | SA    | **Disabled** |

---

## 📈 Endpoint Statistics

| Metric                         | Count |
| ------------------------------ | ----- |
| **Total Active Controllers**   | 17    |
| **Total Active Endpoints**     | ~118  |
| **Public (no auth) Endpoints** | 9     |
| **Role-restricted Endpoints**  | ~109  |
| **Disabled (Audit) Endpoints** | 4     |

### Public Endpoints Breakdown (Production)

Only these 9 endpoints should remain public — all are unauthenticated identity flows:

| Endpoint                                 | Purpose                |
| ---------------------------------------- | ---------------------- |
| `POST /auth/register/org-admin`          | Org admin registration |
| `POST /auth/login`                       | Normal user login      |
| `POST /auth/super-admin/login`           | Super admin login      |
| `POST /auth/org-admin/login`             | Org admin login        |
| `POST /auth/refresh-tokens`              | Token refresh          |
| `POST /auth/forgot-password`             | Password reset request |
| `POST /auth/forgot-password/super-admin` | SA password reset      |
| `POST /auth/reset-password`              | Password reset action  |
| `POST /auth/activate-account`            | Account activation     |

---

## ✅ Validation & Error Handling

### Global Validation Pipe

```typescript
// main.ts
app.useGlobalPipes(
  new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
    transformOptions: {
      enableImplicitConversion: true,
    },
  }),
);
```

### HTTP Exception Filter

The global `HttpExceptionFilter` catches all exceptions and returns a consistent JSON response:

```json
{
  "statusCode": 400,
  "timestamp": "2026-03-04T12:00:00.000Z",
  "path": "/meetings",
  "message": "Validation failed"
}
```

### Standard Error Codes

| Status Code | Meaning                        |
| ----------- | ------------------------------ |
| `400`       | Bad Request / Validation Error |
| `401`       | Unauthorized                   |
| `403`       | Forbidden (insufficient role)  |
| `404`       | Resource Not Found             |
| `409`       | Conflict (duplicate resource)  |
| `429`       | Too Many Requests (throttled)  |
| `500`       | Internal Server Error          |

---

## 🧪 Testing

### Run Tests

```bash
# Unit tests
pnpm run test

# E2E tests
pnpm run test:e2e

# Test coverage
pnpm run test:cov

# Watch mode
pnpm run test:watch
```

### Test Structure

```
server/
├── test/
│   ├── app.e2e-spec.ts          # E2E tests
│   └── jest-e2e.json            # E2E Jest config
└── src/modules/
    └── */*.service.spec.ts      # Unit tests per module
```

---

## ✨ Best Practices

### 1. Code Organisation

- One feature per module
- Keep controllers thin, services fat
- Use DTOs for all inputs/outputs
- Separate business logic from data access

### 2. Security

- Never expose passwords in responses
- Use bcrypt for password hashing
- Rate limiting is enforced globally via `@nestjs/throttler`
- Validate all user inputs with `class-validator`
- Use parameterised queries (TypeORM handles this)
- Global JWT guard ensures auth by default
- **Every authenticated endpoint must have an explicit `@Roles()` decorator — never leave role checks undefined**

### 3. Performance

- Use database indexing for frequently queried columns
- Implement pagination on all list endpoints
- Use `select` to limit returned fields
- Cache frequently accessed data where appropriate

### 4. Error Handling

- Use appropriate HTTP status codes
- Provide meaningful error messages
- Log errors for debugging via logger middleware
- Never expose sensitive information in error responses

### 5. Documentation

- Document all endpoints with Swagger decorators (`@ApiTags`, `@ApiOperation`, `@ApiBearerAuth`)
- Keep this guide updated when adding new endpoints
- Comment complex business logic

### 6. File Uploads

- Use `FileInterceptor` from `@nestjs/platform-express`
- Use `ParseJsonPipe` for multipart form metadata
- Validate file types and sizes
- Storage directories are defined in `StorageDirectory` enum

### 7. Git Workflow

- Use feature branches
- Write descriptive commit messages
- Review code before merging
- Keep commits atomic and focused

---

## 📚 Additional Resources

- [NestJS Documentation](https://docs.nestjs.com/)
- [TypeORM Documentation](https://typeorm.io/)
- [Passport.js Documentation](http://www.passportjs.org/)
- [class-validator Docs](https://github.com/typestack/class-validator)
- [Swagger / OpenAPI for NestJS](https://docs.nestjs.com/openapi/introduction)
- [RESTful API Design Best Practices](https://restfulapi.net/)

---

**Last Updated**: March 2026
**Version**: 2.1.0
**Maintainer**: Backend Team
