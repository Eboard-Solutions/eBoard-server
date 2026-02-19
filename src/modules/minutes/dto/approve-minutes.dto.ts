import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsString, IsBoolean } from 'class-validator';

export class ApproveMinutesDto {
  @ApiProperty({ example: true })
  @IsBoolean()
  approved: boolean;

  @ApiProperty({ example: 'Approved with minor corrections', required: false })
  @IsString()
  @IsOptional()
  comments?: string;
}
