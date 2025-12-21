import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString } from 'class-validator';
import { OrgStatus } from 'src/common/enums/status.enum';

export class ApproveOrganisationDto {
  @ApiProperty({ example: '123e4567-e89b-12d3-a456-426614174000' })
  @IsString()
  organisationId: string;

  @ApiProperty({ example: OrgStatus.APPROVED })
  @IsEnum(OrgStatus)
  status: OrgStatus.APPROVED | OrgStatus.REJECTED;

  @ApiProperty({ example: 'Optional reason for rejection' })
  @IsOptional()
  @IsString()
  rejectionReason?: string;
}
