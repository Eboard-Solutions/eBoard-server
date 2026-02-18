import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsOptional, IsBoolean, IsArray, IsEnum, IsNumber, IsUUID, Min, Max, ValidateNested, ArrayMinSize } from 'class-validator';
import { Type } from 'class-transformer';
import { PollStatus } from 'src/common/enums/poll-status.enum';
import { PollOption } from '../models/poll-option.model';

export class CreatePollDto {
    @ApiProperty({ example: 'What is your favorite framework?' })
    @IsString()
    @IsNotEmpty()
    question: string;

    @ApiPropertyOptional({ example: 'This poll helps us decide our next stack.' })
    @IsString()
    @IsOptional()
    description?: string;

@ApiProperty({ type: [PollOption], minItems: 2 })
    @IsArray()
    @ValidateNested({ each: true })
    @ArrayMinSize(2)
    @Type(() => PollOption)
    options: PollOption[];

    @ApiPropertyOptional({ default: false })
    @IsBoolean()
    @IsOptional()
    anonymous?: boolean;

    @ApiPropertyOptional({ default: false })
    @IsBoolean()
    @IsOptional()
    multipleChoice?: boolean;

    @ApiPropertyOptional({ default: false })
    @IsBoolean()
    @IsOptional()
    requireQuorum?: boolean;

    @ApiPropertyOptional({ minimum: 1, maximum: 100, example: 50 })
    @IsNumber()
    @IsOptional()
    @Min(1)
    @Max(100)
    quorumPercentage?: number;

    @ApiPropertyOptional({ enum: PollStatus, default: PollStatus.DRAFT })
    @IsEnum(PollStatus)
    @IsOptional()
    status?: PollStatus;

    @ApiProperty({ example: 1735689600000, description: 'Unix timestamp in milliseconds' })
    @IsNumber()
    @IsNotEmpty()
    expiresAt: number;

    @ApiPropertyOptional({ example: 'uuid-v4-meeting-id' })
    @IsUUID()
    @IsOptional()
    meetingId?: string;
}