export enum eMEETING_FORMAT {
  ONLINE = 'online',
  PHYSICAL = 'physical',
  HYBRID = 'hybrid',
}

export enum eMEETING_STATUS {
  SCHEDULED = 'scheduled',
  INPROGRESS = 'inProgress',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled',
}

export enum eMEETING_TYPE {
  REGULAR = 'regular',
  SPECIAL = 'special',
  EMERGENCY = 'emergency',
  ANNUAL = 'annual',
}

export enum eMEETING_PRIORITY {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
}

export enum eFREQUENCY {
  ONCE = 'once',
  WEEKLY = 'weekly',
  MONTHLY = 'monthly',
  YEARLY = 'yearly',
  CUSTOM = 'custom',
}

export enum eATTENDANCE_STATUS {
  INVITED = 'invited',
  ACCEPTED = 'accepted',
  DECLINED = 'declined',
  TENTATIVE = 'tentative',
  ATTENDED = 'attended',
  ABSENT = 'absent',
  CHECKED_IN = 'checkedIn',
}

//for video conferencing
export enum eMEETING_SESSION_STATUS {
  WAITING = 'waiting',
  ACTIVE = 'active',
  PAUSED = 'paused',
  ENDED = 'ended',
}

export enum ePARTICIPANT_STATUS {
  JOINING = 'joining',
  CONNECTED = 'connected',
  DISCONNECTED = 'disconnected',
  LEFT = 'left',
}

export enum eMEDIA_TYPE {
  AUDIO = 'audio',
  VIDEO = 'video',
  SCREEN = 'screen',
}

export enum eRECORDING_STATUS {
  PENDING = 'pending',
  RECORDING = 'recording',
  PROCESSING = 'processing',
  COMPLETED = 'completed',
  FAILED = 'failed',
}

export enum eTRANSCRIPT_STATUS {
  PENDING = 'pending',
  TRANSCRIBING = 'transcribing',
  COMPLETED = 'completed',
  PROCESSING = 'processing',
  FAILED = 'failed',
}

export enum eMINUTES_STATUS {
  DRAFT = 'draft',
  IN_PROGRESS = 'in_progress',
  REVIEW = 'review',
  APPROVED = 'approved',
  PUBLISHED = 'published',
}

export enum eREMINDER_TYPE {
  EMAIL = 'email',
  IN_APP = 'in_app',
  WHATSAPP = 'whatsapp',
  SMS = 'sms',
}

export enum eREMINDER_STATUS {
  SCHEDULED = 'scheduled',
  SENT = 'sent',
  FAILED = 'failed',
  CANCELLED = 'cancelled',
}

export enum eNOTE_TYPE {
  GENERAL = 'general',
  DECISION = 'decision',
  ACTION_ITEM = 'action_item',
  DISCUSSION = 'discussion',
  VOTE = 'vote',
}

export enum eCHECK_IN_METHOD {
  QR_CODE = 'qr_code',
  PIN = 'pin',
  MANUAL = 'manual',
  AUTO = 'auto',
}

export enum eAGENDA_ITEM_TYPE {
  DISCUSSION = 'discussion',
  DECISION = 'decision',
  INFORMATION = 'information',
  ACTION = 'action',
  PRESENTATION = 'presentation',
  VOTE = 'vote',
}

export enum eAGENDA_STATUS {
  DRAFT = 'draft',
  PUBLISHED = 'published',
  IN_PROGRESS = 'in_progress',
  COMPLETED = 'completed',
}
