import { ApiProperty } from '@nestjs/swagger';
import { IsUUID, IsOptional, IsString } from 'class-validator';

export class SubmitForReviewDto {
  @ApiProperty({
    example: ['reviewer-uuid-1'],
    type: [String],
    required: false,
  })
  @IsUUID('4', { each: true })
  @IsOptional()
  reviewerIds?: string[];

  @ApiProperty({ example: 'Please review these minutes', required: false })
  @IsString()
  @IsOptional()
  notes?: string;
}
