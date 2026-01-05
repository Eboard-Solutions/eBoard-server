export interface RecordAuditParams {
  eventType: string;
  performedBy?: string;
  performerEmail?: string;
  performerRole?: string;
  affectedUser?: string;
  affectedEmail?: string;
  relatedOrg?: string;
  details?: string;
  extraData?: Record<string, any>;
  sourceIp?: string;
  clientInfo?: string;
  wasSuccessful?: boolean;
  failureReason?: string;
}
