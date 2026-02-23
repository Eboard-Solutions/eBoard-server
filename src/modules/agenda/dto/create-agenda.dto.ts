import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsOptional, IsUUID } from 'class-validator';

export class CreateAgendaDto {
  @ApiProperty({ example: 'Board Meeting Agenda - Q4 2026' })
  @IsString()
  @IsNotEmpty()
  title: string;

  @ApiProperty({
    example: 'Agenda for quarterly board meeting',
    required: false,
  })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiProperty({ example: 'meeting-uuid' })
  @IsUUID()
  @IsNotEmpty()
  meetingId: string;
}
