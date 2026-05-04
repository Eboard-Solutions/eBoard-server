import { Expose, Type } from 'class-transformer';
import { OrgStatus } from 'src/common/enums/status.enum';

export class OrganisationUserResponseDto {
  @Expose()
  userId: string;

  @Expose()
  firstName: string;

  @Expose()
  lastName: string;

  @Expose()
  email: string;

  @Expose()
  role: string;

  @Expose()
  title: string | null;

  @Expose()
  phoneNumber: string | null;

  @Expose()
  profilePictureUrl: string | null;

  @Expose()
  status: string;
}

export class OrganisationResponseDto {
  @Expose()
  organisationId: string;

  @Expose()
  organisationName: string;

  @Expose()
  orgCode: string | null;

  @Expose()
  OrgEmail: string;

  @Expose()
  description: string;

  @Expose()
  address: string;

  @Expose()
  phoneNumber: string;

  @Expose()
  websiteUrl: string;

  @Expose()
  logoUrl: string;

  @Expose()
  isActive: boolean;

  @Expose()
  status: OrgStatus;

  @Expose()
  @Type(() => OrganisationUserResponseDto)
  users: OrganisationUserResponseDto[];

  @Expose()
  approvedAt: Date | null;

  @Expose()
  createdAt: Date;

  @Expose()
  updatedAt: Date;
}

export class OrganisationListResponseDto {
  @Expose()
  organisationId: string;

  @Expose()
  organisationName: string;

  @Expose()
  orgCode: string | null;

  @Expose()
  OrgEmail: string;

  @Expose()
  description: string;

  @Expose()
  status: OrgStatus;

  @Expose()
  isActive: boolean;

  @Expose()
  createdAt: Date;
}