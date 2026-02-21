import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean, IsOptional, IsEnum } from 'class-validator';

export class UpdateParticipantDto {
  @ApiProperty({ example: true, required: false })
  @IsBoolean()
  @IsOptional()
  audioEnabled?: boolean;

  @ApiProperty({ example: true, required: false })
  @IsBoolean()
  @IsOptional()
  videoEnabled?: boolean;

  @ApiProperty({ example: false, required: false })
  @IsBoolean()
  @IsOptional()
  screenShareEnabled?: boolean;

  @ApiProperty({ example: false, required: false })
  @IsBoolean()
  @IsOptional()
  isHandRaised?: boolean;

  @ApiProperty({
    example: 'good',
    enum: ['excellent', 'good', 'poor', 'bad', 'fair'],
    required: false,
  })
  @IsEnum(['excellent', 'good', 'poor', 'bad', 'fair'])
  @IsOptional()
  connectionQuality?: 'excellent' | 'good' | 'poor' | 'bad' | 'fair';

  @ApiProperty({
    example: 'presenter',
    enum: ['host', 'co-host', 'presenter', 'participant'],
    required: false,
  })
  @IsEnum(['host', 'co-host', 'presenter', 'participant'])
  @IsOptional()
  sessionRole?: 'host' | 'co-host' | 'presenter' | 'participant';
}
