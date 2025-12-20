export enum UserStatus {
  ACTIVE = 'active',
  PENDING = 'pending', //to be discussed if to replace with INVITED
  SUSPENDED = 'suspended',
  INVITED = 'invited',
  DEACTIVATED = 'deactivated',
}

export enum OrgStatus {
  PENDING = 'pending',
  APPROVED = 'approved',
  REJECTED = 'rejected',
  SUSPENDED = 'suspended',
}
