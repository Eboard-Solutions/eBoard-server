import {
  Column,
  Entity,
  PrimaryGeneratedColumn,
  BeforeInsert,
  PrimaryColumn,
} from 'typeorm';

@Entity()
export class OrganizationSettingEntity {
  @PrimaryColumn()
  id: string;

  @Column({ default: 'E-Board' })
  appName: string;

  @Column({nullable: true})
  logoBlobName?: string;

  @Column({
    type: 'jsonb',
    default: {
      name: '',
      contactEmail: '',
      address: '',
      logoUrl: '',
      taxId: '',
    },
  })
  organizationSettings: {
    name: string;
    contactEmail: string;
    address: string;
    logoUrl: string;
    taxId: string;
  };

  @Column({
    type: 'jsonb',
    default: {
      allowSelfRegistration: false,
      requireVerification: true,
      allowProfilePhotos: true,
      maxMembers: 50,
    },
  })
  memberSettings: {
    allowSelfRegistration: boolean;
    requireVerification: boolean;
    allowProfilePhotos: boolean;
    maxMembers: number;
  };

  @Column({
    type: 'jsonb',
    default: {
      emailNotifications: true,
      meetingReminders: true,
      taskAssignments: false,
      weeklyDigest: true,
    },
  })
  notificationSettings: {
    emailNotifications: boolean;
    meetingReminders: boolean;
    taskAssignments: boolean;
    weeklyDigest: boolean;
  };

  @Column({
    type: 'jsonb',
    default: {
      pinRequired: true,
      sessionTimeout: 900,
      auditLogEnabled: true,
      dataEncryption: true,
      autoLogout: true,
    },
  })
  securitySettings: {
    pinRequired: boolean;
    sessionTimeout: number;
    auditLogEnabled: boolean;
    dataEncryption: boolean;
    autoLogout: boolean;
  };

  @Column({
    type: 'jsonb',
    default: {
      googleCalendarEnabled: false,
      slackEnabled: false,
      outlookEnabled: false,
    },
  })
  integrationSettings: {
    googleCalendarEnabled: boolean;
    slackEnabled: boolean;
    outlookEnabled: boolean;
  };

  @Column({
    type: 'bigint',
    transformer: {
      to: (value: number) => value,
      from: (value: string) => parseInt(value, 10),
    },
  })
  createdAt: number;

  @BeforeInsert()
  setCreatedAt() {
    if (!this.createdAt) {
      this.createdAt = Date.now();
    }
  }

  @Column({ default: 1 })
  version: number;
}
