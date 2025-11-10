# E-Board MIS - Backend Development Guide

## 📋 Table of Contents

1. [Overview](#overview)
2. [Technology Stack](#technology-stack)
3. [Project Structure](#project-structure)
4. [Setup Instructions](#setup-instructions)
5. [Database Schema](#database-schema)
6. [API Architecture](#api-architecture)
7. [Authentication & Authorization](#authentication--authorization)
8. [Module Documentation](#module-documentation)
9. [API Endpoints](#api-endpoints)
10. [Validation & Error Handling](#validation--error-handling)
11. [Testing](#testing)
12. [Best Practices](#best-practices)

---

## 🎯 Overview

The E-Board MIS backend is built with **NestJS**, a progressive Node.js framework that provides a robust architecture for building scalable server-side applications. It uses TypeScript, follows SOLID principles, and implements a modular, testable architecture.

### Key Features

- **RESTful API** with versioning (v1)
- **JWT-based authentication** with refresh tokens
- **Role-based access control** (RBAC)
- **PostgreSQL database** with Prisma ORM
- **Swagger/OpenAPI** documentation
- **Comprehensive validation** with class-validator
- **Global error handling**
- **Logging and monitoring**
- **File upload support** (local/S3)
- **Real-time notifications** with WebSockets

---

## 🛠️ Technology Stack

| Technology        | Version | Purpose                   |
| ----------------- | ------- | ------------------------- |
| NestJS            | 10.x    | Backend framework         |
| TypeScript        | 5.x     | Programming language      |
| Node.js           | 18.x+   | Runtime environment       |
| PostgreSQL        | 15.x    | Primary database          |
| Prisma            | 5.x     | ORM and database toolkit  |
| Passport          | 0.7.x   | Authentication middleware |
| JWT               | 9.x     | Token generation          |
| class-validator   | 0.14.x  | DTO validation            |
| class-transformer | 0.5.x   | Object transformation     |
| bcrypt            | 5.x     | Password hashing          |
| Swagger           | 7.x     | API documentation         |
| Jest              | 29.x    | Testing framework         |
| Winston           | 3.x     | Logging                   |

---

## 📁 Project Structure

```
backend/
├── src/
│   ├── modules/                    # Feature modules
│   │   ├── auth/                   # Authentication module
│   │   │   ├── dto/               # Data Transfer Objects
│   │   │   │   ├── login.dto.ts
│   │   │   │   ├── register.dto.ts
│   │   │   │   └── refresh-token.dto.ts
│   │   │   ├── guards/            # Auth guards
│   │   │   │   ├── jwt-auth.guard.ts
│   │   │   │   └── local-auth.guard.ts
│   │   │   ├── strategies/        # Passport strategies
│   │   │   │   ├── jwt.strategy.ts
│   │   │   │   └── local.strategy.ts
│   │   │   ├── auth.controller.ts
│   │   │   ├── auth.service.ts
│   │   │   ├── auth.service.spec.ts
│   │   │   └── auth.module.ts
│   │   │
│   │   ├── users/                  # User management
│   │   │   ├── dto/
│   │   │   │   ├── create-user.dto.ts
│   │   │   │   ├── update-user.dto.ts
│   │   │   │   └── user-response.dto.ts
│   │   │   ├── users.controller.ts
│   │   │   ├── users.service.ts
│   │   │   ├── users.service.spec.ts
│   │   │   └── users.module.ts
│   │   │
│   │   ├── organizations/          # Organization management
│   │   │   ├── dto/
│   │   │   │   ├── create-organization.dto.ts
│   │   │   │   └── update-organization.dto.ts
│   │   │   ├── organizations.controller.ts
│   │   │   ├── organizations.service.ts
│   │   │   └── organizations.module.ts
│   │   │
│   │   ├── meetings/               # Meeting management
│   │   │   ├── dto/
│   │   │   │   ├── create-meeting.dto.ts
│   │   │   │   ├── update-meeting.dto.ts
│   │   │   │   ├── create-agenda.dto.ts
│   │   │   │   ├── create-minutes.dto.ts
│   │   │   │   └── add-attendee.dto.ts
│   │   │   ├── meetings.controller.ts
│   │   │   ├── meetings.service.ts
│   │   │   ├── agendas.controller.ts
│   │   │   ├── agendas.service.ts
│   │   │   ├── minutes.controller.ts
│   │   │   ├── minutes.service.ts
│   │   │   └── meetings.module.ts
│   │   │
│   │   ├── documents/              # Document management
│   │   │   ├── dto/
│   │   │   │   ├── upload-document.dto.ts
│   │   │   │   └── update-document.dto.ts
│   │   │   ├── documents.controller.ts
│   │   │   ├── documents.service.ts
│   │   │   └── documents.module.ts
│   │   │
│   │   ├── resolutions/            # Resolution & voting
│   │   │   ├── dto/
│   │   │   │   ├── create-resolution.dto.ts
│   │   │   │   ├── update-resolution.dto.ts
│   │   │   │   └── cast-vote.dto.ts
│   │   │   ├── resolutions.controller.ts
│   │   │   ├── resolutions.service.ts
│   │   │   ├── votes.controller.ts
│   │   │   ├── votes.service.ts
│   │   │   └── resolutions.module.ts
│   │   │
│   │   └── notifications/          # Notification system
│   │       ├── dto/
│   │       │   └── create-notification.dto.ts
│   │       ├── notifications.controller.ts
│   │       ├── notifications.service.ts
│   │       ├── notifications.gateway.ts
│   │       └── notifications.module.ts
│   │
│   ├── common/                     # Shared utilities
│   │   ├── decorators/
│   │   │   ├── roles.decorator.ts
│   │   │   ├── current-user.decorator.ts
│   │   │   └── public.decorator.ts
│   │   ├── guards/
│   │   │   ├── jwt-auth.guard.ts
│   │   │   └── roles.guard.ts
│   │   ├── filters/
│   │   │   └── http-exception.filter.ts
│   │   ├── interceptors/
│   │   │   ├── logging.interceptor.ts
│   │   │   └── transform.interceptor.ts
│   │   └── pipes/
│   │       └── validation.pipe.ts
│   │
│   ├── config/                     # Configuration files
│   │   ├── database.config.ts
│   │   ├── jwt.config.ts
│   │   ├── app.config.ts
│   │   └── swagger.config.ts
│   │
│   ├── shared/                     # Shared types & constants
│   │   ├── interfaces/
│   │   │   ├── response.interface.ts
│   │   │   └── pagination.interface.ts
│   │   ├── types/
│   │   │   ├── user-roles.type.ts
│   │   │   └── meeting-status.type.ts
│   │   └── constants/
│   │       └── app.constants.ts
│   │
│   ├── prisma/                     # Prisma client
│   │   └── prisma.service.ts
│   │
│   ├── app.module.ts              # Root module
│   ├── app.controller.ts          # Health check
│   ├── app.service.ts
│   └── main.ts                    # Application entry
│
├── prisma/
│   ├── schema.prisma              # Database schema
│   ├── migrations/                # Migration files
│   └── seed.ts                    # Database seeding
│
├── test/
│   ├── unit/                      # Unit tests
│   ├── e2e/                       # E2E tests
│   │   └── app.e2e-spec.ts
│   └── jest-e2e.json
│
├── .env.example                   # Environment template
├── .eslintrc.js                   # ESLint config
├── .prettierrc                    # Prettier config
├── nest-cli.json                  # NestJS CLI config
├── package.json                   # Dependencies
├── tsconfig.json                  # TypeScript config
└── tsconfig.build.json            # Build config
```

---

## 🚀 Setup Instructions

### Prerequisites

- Node.js v18+ installed
- PostgreSQL v15+ installed and running
- npm or pnpm package manager

### Step-by-Step Setup

#### 1. Create NestJS Project

```bash
# Install NestJS CLI globally
npm i -g @nestjs/cli

# Create new project
nest new backend

# Choose your package manager (npm/pnpm)
cd backend
```

#### 2. Install Dependencies

```bash
# Core dependencies
npm install @nestjs/common @nestjs/core @nestjs/platform-express

# Prisma ORM
npm install @prisma/client
npm install -D prisma

# Authentication
npm install @nestjs/passport passport passport-local passport-jwt
npm install @nestjs/jwt bcrypt
npm install -D @types/passport-local @types/passport-jwt @types/bcrypt

# Validation
npm install class-validator class-transformer

# Configuration
npm install @nestjs/config

# Swagger
npm install @nestjs/swagger swagger-ui-express

# File upload
npm install @nestjs/platform-express multer
npm install -D @types/multer

# WebSockets (for notifications)
npm install @nestjs/websockets @nestjs/platform-socket.io

# Logging
npm install winston nest-winston

# Testing
npm install -D @nestjs/testing supertest @types/supertest
```

#### 3. Setup Environment Variables

Create `.env` file:

```env
# Application
NODE_ENV=development
PORT=3000
API_VERSION=v1

# Database
DATABASE_URL="postgresql://postgres:password@localhost:5432/eboard_db?schema=public"

# JWT
JWT_SECRET=your-super-secret-jwt-key-min-32-characters-long
JWT_EXPIRES_IN=15m
REFRESH_TOKEN_SECRET=your-refresh-token-secret-min-32-characters
REFRESH_TOKEN_EXPIRES_IN=7d

# CORS
CORS_ORIGIN=http://localhost:3001

# File Upload
MAX_FILE_SIZE=10485760
UPLOAD_DIR=./uploads

# AWS S3 (Optional)
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=
AWS_SECRET_ACCESS_KEY=
AWS_S3_BUCKET=

# Email
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=
SMTP_PASSWORD=

# Frontend
FRONTEND_URL=http://localhost:3001
```

#### 4. Initialize Prisma

```bash
# Initialize Prisma
npx prisma init

# This creates:
# - prisma/schema.prisma
# - .env file (if doesn't exist)
```

#### 5. Create Database Schema

Edit `prisma/schema.prisma` (see Database Schema section below)

#### 6. Run Migrations

```bash
# Generate Prisma Client
npx prisma generate

# Create and apply migration
npx prisma migrate dev --name init

# Seed database (optional)
npx prisma db seed
```

#### 7. Start Development Server

```bash
# Development mode with hot-reload
npm run start:dev

# Production mode
npm run build
npm run start:prod
```

Server will be available at: `http://localhost:3000`
API Docs: `http://localhost:3000/api/docs`

---

## 🗄️ Database Schema

### Prisma Schema (`prisma/schema.prisma`)

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

// Enums
enum UserRole {
  SUPER_ADMIN
  ADMIN
  CHAIRPERSON
  BOARD_MEMBER
  SECRETARY
  OBSERVER
}

enum MeetingStatus {
  DRAFT
  SCHEDULED
  IN_PROGRESS
  COMPLETED
  CANCELLED
}

enum ResolutionStatus {
  DRAFT
  OPEN
  VOTING
  APPROVED
  REJECTED
  DEFERRED
}

enum VoteType {
  FOR
  AGAINST
  ABSTAIN
}

enum DocumentType {
  AGENDA
  MINUTES
  REPORT
  PRESENTATION
  OTHER
}

enum NotificationType {
  MEETING_CREATED
  MEETING_UPDATED
  MEETING_CANCELLED
  DOCUMENT_UPLOADED
  RESOLUTION_CREATED
  VOTE_CAST
  COMMENT_ADDED
}

// Models
model User {
  id                String    @id @default(uuid())
  email             String    @unique
  password          String
  firstName         String
  lastName          String
  role              UserRole  @default(BOARD_MEMBER)
  phoneNumber       String?
  profileImage      String?
  isActive          Boolean   @default(true)
  emailVerified     Boolean   @default(false)
  lastLogin         DateTime?
  refreshToken      String?

  organizationId    String?
  organization      Organization? @relation(fields: [organizationId], references: [id])

  createdMeetings   Meeting[]         @relation("MeetingCreator")
  attendances       MeetingAttendee[]
  votes             Vote[]
  documents         Document[]
  notifications     Notification[]
  auditLogs         AuditLog[]

  createdAt         DateTime  @default(now())
  updatedAt         DateTime  @updatedAt

  @@index([email])
  @@index([organizationId])
}

model Organization {
  id              String    @id @default(uuid())
  name            String
  description     String?
  address         String?
  phoneNumber     String?
  email           String?
  website         String?
  logo            String?
  isActive        Boolean   @default(true)

  users           User[]
  meetings        Meeting[]
  documents       Document[]

  createdAt       DateTime  @default(now())
  updatedAt       DateTime  @updatedAt
}

model Meeting {
  id              String          @id @default(uuid())
  title           String
  description     String?
  meetingDate     DateTime
  startTime       DateTime
  endTime         DateTime?
  location        String?
  meetingLink     String?
  status          MeetingStatus   @default(DRAFT)

  organizationId  String
  organization    Organization    @relation(fields: [organizationId], references: [id], onDelete: Cascade)

  createdById     String
  createdBy       User            @relation("MeetingCreator", fields: [createdById], references: [id])

  agendaItems     AgendaItem[]
  minutes         Minutes?
  attendees       MeetingAttendee[]
  documents       Document[]
  resolutions     Resolution[]

  createdAt       DateTime        @default(now())
  updatedAt       DateTime        @updatedAt

  @@index([organizationId])
  @@index([createdById])
  @@index([meetingDate])
  @@index([status])
}

model AgendaItem {
  id              String    @id @default(uuid())
  title           String
  description     String?
  orderIndex      Int
  duration        Int?      // in minutes
  presenter       String?

  meetingId       String
  meeting         Meeting   @relation(fields: [meetingId], references: [id], onDelete: Cascade)

  createdAt       DateTime  @default(now())
  updatedAt       DateTime  @updatedAt

  @@index([meetingId])
}

model Minutes {
  id              String    @id @default(uuid())
  content         String
  summary         String?
  recordedBy      String

  meetingId       String    @unique
  meeting         Meeting   @relation(fields: [meetingId], references: [id], onDelete: Cascade)

  createdAt       DateTime  @default(now())
  updatedAt       DateTime  @updatedAt
}

model MeetingAttendee {
  id              String    @id @default(uuid())
  status          String    @default("INVITED") // INVITED, ACCEPTED, DECLINED, ATTENDED
  responseDate    DateTime?
  notes           String?

  meetingId       String
  meeting         Meeting   @relation(fields: [meetingId], references: [id], onDelete: Cascade)

  userId          String
  user            User      @relation(fields: [userId], references: [id], onDelete: Cascade)

  createdAt       DateTime  @default(now())
  updatedAt       DateTime  @updatedAt

  @@unique([meetingId, userId])
  @@index([meetingId])
  @@index([userId])
}

model Document {
  id              String        @id @default(uuid())
  title           String
  description     String?
  fileName        String
  fileSize        Int
  fileType        String
  fileUrl         String
  documentType    DocumentType  @default(OTHER)
  version         Int           @default(1)

  organizationId  String
  organization    Organization  @relation(fields: [organizationId], references: [id], onDelete: Cascade)

  meetingId       String?
  meeting         Meeting?      @relation(fields: [meetingId], references: [id], onDelete: SetNull)

  uploadedById    String
  uploadedBy      User          @relation(fields: [uploadedById], references: [id])

  createdAt       DateTime      @default(now())
  updatedAt       DateTime      @updatedAt

  @@index([organizationId])
  @@index([meetingId])
  @@index([uploadedById])
}

model Resolution {
  id              String            @id @default(uuid())
  title           String
  description     String
  proposedBy      String
  status          ResolutionStatus  @default(DRAFT)
  votingStartDate DateTime?
  votingEndDate   DateTime?
  requiresQuorum  Boolean           @default(true)
  quorumPercentage Int              @default(50)

  meetingId       String
  meeting         Meeting           @relation(fields: [meetingId], references: [id], onDelete: Cascade)

  votes           Vote[]

  createdAt       DateTime          @default(now())
  updatedAt       DateTime          @updatedAt

  @@index([meetingId])
  @@index([status])
}

model Vote {
  id              String    @id @default(uuid())
  voteType        VoteType
  comment         String?

  resolutionId    String
  resolution      Resolution @relation(fields: [resolutionId], references: [id], onDelete: Cascade)

  userId          String
  user            User      @relation(fields: [userId], references: [id], onDelete: Cascade)

  createdAt       DateTime  @default(now())
  updatedAt       DateTime  @updatedAt

  @@unique([resolutionId, userId])
  @@index([resolutionId])
  @@index([userId])
}

model Notification {
  id              String            @id @default(uuid())
  type            NotificationType
  title           String
  message         String
  isRead          Boolean           @default(false)
  data            Json?

  userId          String
  user            User              @relation(fields: [userId], references: [id], onDelete: Cascade)

  createdAt       DateTime          @default(now())

  @@index([userId])
  @@index([isRead])
}

model AuditLog {
  id              String    @id @default(uuid())
  action          String
  entity          String
  entityId        String
  changes         Json?
  ipAddress       String?
  userAgent       String?

  userId          String?
  user            User?     @relation(fields: [userId], references: [id], onDelete: SetNull)

  createdAt       DateTime  @default(now())

  @@index([userId])
  @@index([entity])
  @@index([createdAt])
}
```

### Database Relationships

- **User** ↔ **Organization**: Many-to-One
- **User** ↔ **Meeting**: One-to-Many (creator)
- **Organization** ↔ **Meeting**: One-to-Many
- **Meeting** ↔ **AgendaItem**: One-to-Many
- **Meeting** ↔ **Minutes**: One-to-One
- **Meeting** ↔ **MeetingAttendee**: One-to-Many
- **User** ↔ **MeetingAttendee**: One-to-Many
- **Meeting** ↔ **Document**: One-to-Many
- **Meeting** ↔ **Resolution**: One-to-Many
- **Resolution** ↔ **Vote**: One-to-Many
- **User** ↔ **Vote**: One-to-Many
- **User** ↔ **Notification**: One-to-Many

---

## 🏗️ API Architecture

### Module Structure

Each module follows this structure:

```
module/
├── dto/                    # Data Transfer Objects
│   ├── create-*.dto.ts    # Creation DTOs
│   ├── update-*.dto.ts    # Update DTOs
│   └── response-*.dto.ts  # Response DTOs
├── entities/               # Prisma entities (optional)
├── *.controller.ts        # HTTP request handlers
├── *.service.ts           # Business logic
├── *.service.spec.ts      # Service tests
└── *.module.ts            # Module definition
```

### Controller Example

```typescript
// users.controller.ts
import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  Query,
} from "@nestjs/common";
import { ApiTags, ApiOperation, ApiBearerAuth } from "@nestjs/swagger";
import { UsersService } from "./users.service";
import { CreateUserDto } from "./dto/create-user.dto";
import { UpdateUserDto } from "./dto/update-user.dto";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
import { RolesGuard } from "../common/guards/roles.guard";
import { Roles } from "../common/decorators/roles.decorator";
import { UserRole } from "@prisma/client";

@ApiTags("users")
@ApiBearerAuth()
@Controller("api/v1/users")
@UseGuards(JwtAuthGuard, RolesGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Post()
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: "Create a new user" })
  create(@Body() createUserDto: CreateUserDto) {
    return this.usersService.create(createUserDto);
  }

  @Get()
  @ApiOperation({ summary: "Get all users" })
  findAll(@Query("page") page: number = 1, @Query("limit") limit: number = 10) {
    return this.usersService.findAll(page, limit);
  }

  @Get(":id")
  @ApiOperation({ summary: "Get user by ID" })
  findOne(@Param("id") id: string) {
    return this.usersService.findOne(id);
  }

  @Patch(":id")
  @ApiOperation({ summary: "Update user" })
  update(@Param("id") id: string, @Body() updateUserDto: UpdateUserDto) {
    return this.usersService.update(id, updateUserDto);
  }

  @Delete(":id")
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: "Delete user" })
  remove(@Param("id") id: string) {
    return this.usersService.remove(id);
  }
}
```

### Service Example

```typescript
// users.service.ts
import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { CreateUserDto } from "./dto/create-user.dto";
import { UpdateUserDto } from "./dto/update-user.dto";
import * as bcrypt from "bcrypt";

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  async create(createUserDto: CreateUserDto) {
    const hashedPassword = await bcrypt.hash(createUserDto.password, 10);

    const user = await this.prisma.user.create({
      data: {
        ...createUserDto,
        password: hashedPassword,
      },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        createdAt: true,
      },
    });

    return user;
  }

  async findAll(page: number = 1, limit: number = 10) {
    const skip = (page - 1) * limit;

    const [users, total] = await Promise.all([
      this.prisma.user.findMany({
        skip,
        take: limit,
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          role: true,
          isActive: true,
          createdAt: true,
        },
        orderBy: {
          createdAt: "desc",
        },
      }),
      this.prisma.user.count(),
    ]);

    return {
      data: users,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        phoneNumber: true,
        isActive: true,
        organization: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!user) {
      throw new NotFoundException(`User with ID ${id} not found`);
    }

    return user;
  }

  async update(id: string, updateUserDto: UpdateUserDto) {
    await this.findOne(id); // Check if exists

    const user = await this.prisma.user.update({
      where: { id },
      data: updateUserDto,
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        updatedAt: true,
      },
    });

    return user;
  }

  async remove(id: string) {
    await this.findOne(id); // Check if exists

    await this.prisma.user.delete({
      where: { id },
    });

    return { message: "User deleted successfully" };
  }
}
```

### DTO Example

```typescript
// create-user.dto.ts
import { ApiProperty } from "@nestjs/swagger";
import {
  IsEmail,
  IsString,
  IsEnum,
  IsOptional,
  MinLength,
  MaxLength,
} from "class-validator";
import { UserRole } from "@prisma/client";

export class CreateUserDto {
  @ApiProperty({ example: "john.doe@example.com" })
  @IsEmail()
  email: string;

  @ApiProperty({ example: "Password123!", minLength: 8 })
  @IsString()
  @MinLength(8)
  password: string;

  @ApiProperty({ example: "John" })
  @IsString()
  @MinLength(2)
  @MaxLength(50)
  firstName: string;

  @ApiProperty({ example: "Doe" })
  @IsString()
  @MinLength(2)
  @MaxLength(50)
  lastName: string;

  @ApiProperty({ enum: UserRole, default: UserRole.BOARD_MEMBER })
  @IsEnum(UserRole)
  @IsOptional()
  role?: UserRole;

  @ApiProperty({ required: false })
  @IsString()
  @IsOptional()
  phoneNumber?: string;

  @ApiProperty({ required: false })
  @IsString()
  @IsOptional()
  organizationId?: string;
}
```

---

## 🔐 Authentication & Authorization

### JWT Strategy

```typescript
// jwt.strategy.ts
import { Injectable, UnauthorizedException } from "@nestjs/common";
import { PassportStrategy } from "@nestjs/passport";
import { ExtractJwt, Strategy } from "passport-jwt";
import { ConfigService } from "@nestjs/config";
import { PrismaService } from "../../prisma/prisma.service";

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    private configService: ConfigService,
    private prisma: PrismaService
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: configService.get("JWT_SECRET"),
    });
  }

  async validate(payload: any) {
    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        organizationId: true,
      },
    });

    if (!user || !user.isActive) {
      throw new UnauthorizedException();
    }

    return user;
  }
}
```

### Auth Service

```typescript
// auth.service.ts
import { Injectable, UnauthorizedException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { PrismaService } from "../prisma/prisma.service";
import * as bcrypt from "bcrypt";
import { LoginDto } from "./dto/login.dto";
import { RegisterDto } from "./dto/register.dto";

@Injectable()
export class AuthService {
  constructor(private prisma: PrismaService, private jwtService: JwtService) {}

  async register(registerDto: RegisterDto) {
    const hashedPassword = await bcrypt.hash(registerDto.password, 10);

    const user = await this.prisma.user.create({
      data: {
        ...registerDto,
        password: hashedPassword,
      },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
      },
    });

    const tokens = await this.generateTokens(user.id, user.email);
    await this.updateRefreshToken(user.id, tokens.refreshToken);

    return {
      user,
      ...tokens,
    };
  }

  async login(loginDto: LoginDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: loginDto.email },
    });

    if (!user || !user.isActive) {
      throw new UnauthorizedException("Invalid credentials");
    }

    const isPasswordValid = await bcrypt.compare(
      loginDto.password,
      user.password
    );

    if (!isPasswordValid) {
      throw new UnauthorizedException("Invalid credentials");
    }

    const tokens = await this.generateTokens(user.id, user.email);
    await this.updateRefreshToken(user.id, tokens.refreshToken);

    await this.prisma.user.update({
      where: { id: user.id },
      data: { lastLogin: new Date() },
    });

    return {
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
      },
      ...tokens,
    };
  }

  async refreshTokens(userId: string, refreshToken: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user || !user.refreshToken) {
      throw new UnauthorizedException("Access denied");
    }

    const isRefreshTokenValid = await bcrypt.compare(
      refreshToken,
      user.refreshToken
    );

    if (!isRefreshTokenValid) {
      throw new UnauthorizedException("Access denied");
    }

    const tokens = await this.generateTokens(user.id, user.email);
    await this.updateRefreshToken(user.id, tokens.refreshToken);

    return tokens;
  }

  async logout(userId: string) {
    await this.prisma.user.update({
      where: { id: userId },
      data: { refreshToken: null },
    });

    return { message: "Logged out successfully" };
  }

  private async generateTokens(userId: string, email: string) {
    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync({ sub: userId, email }, { expiresIn: "15m" }),
      this.jwtService.signAsync({ sub: userId, email }, { expiresIn: "7d" }),
    ]);

    return {
      accessToken,
      refreshToken,
    };
  }

  private async updateRefreshToken(userId: string, refreshToken: string) {
    const hashedRefreshToken = await bcrypt.hash(refreshToken, 10);
    await this.prisma.user.update({
      where: { id: userId },
      data: { refreshToken: hashedRefreshToken },
    });
  }
}
```

### Roles Guard

```typescript
// roles.guard.ts
import { Injectable, CanActivate, ExecutionContext } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { UserRole } from "@prisma/client";

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<UserRole[]>(
      "roles",
      [context.getHandler(), context.getClass()]
    );

    if (!requiredRoles) {
      return true;
    }

    const { user } = context.switchToHttp().getRequest();
    return requiredRoles.some((role) => user.role === role);
  }
}
```

### Roles Decorator

```typescript
// roles.decorator.ts
import { SetMetadata } from "@nestjs/common";
import { UserRole } from "@prisma/client";

export const Roles = (...roles: UserRole[]) => SetMetadata("roles", roles);
```

---

## 📡 API Endpoints

### Authentication Endpoints

| Method | Endpoint                | Description          | Auth Required |
| ------ | ----------------------- | -------------------- | ------------- |
| POST   | `/api/v1/auth/register` | Register new user    | No            |
| POST   | `/api/v1/auth/login`    | Login                | No            |
| POST   | `/api/v1/auth/refresh`  | Refresh access token | No            |
| POST   | `/api/v1/auth/logout`   | Logout               | Yes           |
| GET    | `/api/v1/auth/me`       | Get current user     | Yes           |

### Users Endpoints

| Method | Endpoint                 | Description      | Roles       |
| ------ | ------------------------ | ---------------- | ----------- |
| GET    | `/api/v1/users`          | List all users   | All         |
| GET    | `/api/v1/users/:id`      | Get user by ID   | All         |
| POST   | `/api/v1/users`          | Create user      | Admin       |
| PATCH  | `/api/v1/users/:id`      | Update user      | Admin, Self |
| DELETE | `/api/v1/users/:id`      | Delete user      | Admin       |
| PATCH  | `/api/v1/users/:id/role` | Update user role | Super Admin |

### Organizations Endpoints

| Method | Endpoint                            | Description         | Roles       |
| ------ | ----------------------------------- | ------------------- | ----------- |
| GET    | `/api/v1/organizations`             | List organizations  | All         |
| GET    | `/api/v1/organizations/:id`         | Get organization    | All         |
| POST   | `/api/v1/organizations`             | Create organization | Super Admin |
| PATCH  | `/api/v1/organizations/:id`         | Update organization | Admin       |
| DELETE | `/api/v1/organizations/:id`         | Delete organization | Super Admin |
| GET    | `/api/v1/organizations/:id/members` | Get members         | All         |
| POST   | `/api/v1/organizations/:id/members` | Add member          | Admin       |

### Meetings Endpoints

| Method | Endpoint                                 | Description           | Roles                  |
| ------ | ---------------------------------------- | --------------------- | ---------------------- |
| GET    | `/api/v1/meetings`                       | List meetings         | All                    |
| GET    | `/api/v1/meetings/:id`                   | Get meeting details   | All                    |
| POST   | `/api/v1/meetings`                       | Create meeting        | Admin, Chairperson     |
| PATCH  | `/api/v1/meetings/:id`                   | Update meeting        | Admin, Chairperson     |
| DELETE | `/api/v1/meetings/:id`                   | Delete meeting        | Admin, Chairperson     |
| POST   | `/api/v1/meetings/:id/publish`           | Publish meeting       | Chairperson            |
| POST   | `/api/v1/meetings/:id/cancel`            | Cancel meeting        | Admin, Chairperson     |
| GET    | `/api/v1/meetings/:id/agenda`            | Get agenda            | All                    |
| POST   | `/api/v1/meetings/:id/agenda`            | Add agenda item       | Chairperson, Secretary |
| PATCH  | `/api/v1/meetings/:id/agenda/:itemId`    | Update agenda item    | Chairperson, Secretary |
| DELETE | `/api/v1/meetings/:id/agenda/:itemId`    | Delete agenda item    | Chairperson, Secretary |
| GET    | `/api/v1/meetings/:id/minutes`           | Get minutes           | All                    |
| POST   | `/api/v1/meetings/:id/minutes`           | Create/update minutes | Secretary              |
| GET    | `/api/v1/meetings/:id/attendees`         | Get attendees         | All                    |
| POST   | `/api/v1/meetings/:id/attendees`         | Add attendee          | Chairperson, Secretary |
| PATCH  | `/api/v1/meetings/:id/attendees/:userId` | Update attendance     | Self, Secretary        |

### Documents Endpoints

| Method | Endpoint                               | Description           | Roles           |
| ------ | -------------------------------------- | --------------------- | --------------- |
| GET    | `/api/v1/documents`                    | List documents        | All             |
| GET    | `/api/v1/documents/:id`                | Get document details  | All             |
| POST   | `/api/v1/documents`                    | Upload document       | Board Member+   |
| GET    | `/api/v1/documents/:id/download`       | Download document     | All             |
| DELETE | `/api/v1/documents/:id`                | Delete document       | Admin, Uploader |
| GET    | `/api/v1/documents/meeting/:meetingId` | Get meeting documents | All             |

### Resolutions Endpoints

| Method | Endpoint                          | Description            | Roles              |
| ------ | --------------------------------- | ---------------------- | ------------------ |
| GET    | `/api/v1/resolutions`             | List resolutions       | All                |
| GET    | `/api/v1/resolutions/:id`         | Get resolution details | All                |
| POST   | `/api/v1/resolutions`             | Create resolution      | Admin, Chairperson |
| PATCH  | `/api/v1/resolutions/:id`         | Update resolution      | Admin, Chairperson |
| DELETE | `/api/v1/resolutions/:id`         | Delete resolution      | Admin, Chairperson |
| POST   | `/api/v1/resolutions/:id/vote`    | Cast vote              | Board Member+      |
| GET    | `/api/v1/resolutions/:id/results` | Get voting results     | All                |
| POST   | `/api/v1/resolutions/:id/open`    | Open for voting        | Chairperson        |
| POST   | `/api/v1/resolutions/:id/close`   | Close voting           | Chairperson        |

### Notifications Endpoints

| Method | Endpoint                         | Description             | Roles |
| ------ | -------------------------------- | ----------------------- | ----- |
| GET    | `/api/v1/notifications`          | List user notifications | Self  |
| GET    | `/api/v1/notifications/:id`      | Get notification        | Self  |
| PATCH  | `/api/v1/notifications/:id/read` | Mark as read            | Self  |
| PATCH  | `/api/v1/notifications/read-all` | Mark all as read        | Self  |
| DELETE | `/api/v1/notifications/:id`      | Delete notification     | Self  |

---

## ✅ Validation & Error Handling

### Global Validation Pipe

```typescript
// main.ts
import { ValidationPipe } from "@nestjs/common";

app.useGlobalPipes(
  new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
    transformOptions: {
      enableImplicitConversion: true,
    },
  })
);
```

### HTTP Exception Filter

```typescript
// http-exception.filter.ts
import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
} from "@nestjs/common";
import { Response } from "express";

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest();

    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    const message =
      exception instanceof HttpException
        ? exception.getResponse()
        : "Internal server error";

    response.status(status).json({
      statusCode: status,
      timestamp: new Date().toISOString(),
      path: request.url,
      message,
    });
  }
}
```

### Custom Exceptions

```typescript
// custom exceptions
import { HttpException, HttpStatus } from "@nestjs/common";

export class UserAlreadyExistsException extends HttpException {
  constructor() {
    super("User already exists", HttpStatus.CONFLICT);
  }
}

export class ResourceNotFoundException extends HttpException {
  constructor(resource: string, id: string) {
    super(`${resource} with ID ${id} not found`, HttpStatus.NOT_FOUND);
  }
}
```

---

## 🧪 Testing

### Unit Test Example

```typescript
// users.service.spec.ts
import { Test, TestingModule } from "@nestjs/testing";
import { UsersService } from "./users.service";
import { PrismaService } from "../prisma/prisma.service";

describe("UsersService", () => {
  let service: UsersService;
  let prisma: PrismaService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        {
          provide: PrismaService,
          useValue: {
            user: {
              create: jest.fn(),
              findMany: jest.fn(),
              findUnique: jest.fn(),
              update: jest.fn(),
              delete: jest.fn(),
              count: jest.fn(),
            },
          },
        },
      ],
    }).compile();

    service = module.get<UsersService>(UsersService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  it("should be defined", () => {
    expect(service).toBeDefined();
  });

  describe("findAll", () => {
    it("should return paginated users", async () => {
      const mockUsers = [
        {
          id: "1",
          email: "test@test.com",
          firstName: "Test",
          lastName: "User",
        },
      ];

      jest.spyOn(prisma.user, "findMany").mockResolvedValue(mockUsers as any);
      jest.spyOn(prisma.user, "count").mockResolvedValue(1);

      const result = await service.findAll(1, 10);

      expect(result.data).toEqual(mockUsers);
      expect(result.meta.total).toBe(1);
    });
  });
});
```

### E2E Test Example

```typescript
// app.e2e-spec.ts
import { Test, TestingModule } from "@nestjs/testing";
import { INestApplication } from "@nestjs/common";
import * as request from "supertest";
import { AppModule } from "./../src/app.module";

describe("AuthController (e2e)", () => {
  let app: INestApplication;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  it("/api/v1/auth/register (POST)", () => {
    return request(app.getHttpServer())
      .post("/api/v1/auth/register")
      .send({
        email: "test@example.com",
        password: "Password123!",
        firstName: "John",
        lastName: "Doe",
      })
      .expect(201)
      .expect((res) => {
        expect(res.body).toHaveProperty("user");
        expect(res.body).toHaveProperty("accessToken");
      });
  });

  afterAll(async () => {
    await app.close();
  });
});
```

### Run Tests

```bash
# Unit tests
npm run test

# E2E tests
npm run test:e2e

# Test coverage
npm run test:cov

# Watch mode
npm run test:watch
```

---

## ✨ Best Practices

### 1. Code Organization

- One feature per module
- Keep controllers thin, services fat
- Use DTOs for all inputs/outputs
- Separate business logic from data access

### 2. Security

- Never expose passwords in responses
- Use bcrypt for password hashing
- Implement rate limiting
- Validate all user inputs
- Use parameterized queries (Prisma handles this)

### 3. Performance

- Use database indexing
- Implement pagination
- Use select to limit returned fields
- Cache frequently accessed data

### 4. Error Handling

- Use appropriate HTTP status codes
- Provide meaningful error messages
- Log errors for debugging
- Never expose sensitive information in errors

### 5. Documentation

- Document all endpoints with Swagger
- Write clear commit messages
- Keep README updated
- Comment complex logic

### 6. Testing

- Write unit tests for services
- Write E2E tests for critical flows
- Maintain high test coverage (>80%)
- Use meaningful test descriptions

### 7. Git Workflow

- Use feature branches
- Write descriptive commit messages
- Review code before merging
- Keep commits atomic and focused

---

## 📚 Additional Resources

- [NestJS Documentation](https://docs.nestjs.com/)
- [Prisma Documentation](https://www.prisma.io/docs)
- [Passport.js Documentation](http://www.passportjs.org/)
- [TypeScript Best Practices](https://www.typescriptlang.org/docs/handbook/declaration-files/do-s-and-don-ts.html)
- [RESTful API Design Best Practices](https://restfulapi.net/)

---

**Last Updated**: November 2025
**Version**: 1.0.0
**Maintainer**: Backend Team
