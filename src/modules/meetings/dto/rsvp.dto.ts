import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString } from 'class-validator';
import { eATTENDANCE_STATUS } from 'src/common/enums/meeting.enum';

export class RsvpDto {
  @ApiProperty({
    enum: eATTENDANCE_STATUS,
    example: eATTENDANCE_STATUS.ACCEPTED,
  })
  @IsEnum(eATTENDANCE_STATUS)
  status: eATTENDANCE_STATUS;

  @ApiProperty({ example: 'Looking forward to the meeting', required: false })
  @IsString()
  @IsOptional()
  notes?: string;
}
