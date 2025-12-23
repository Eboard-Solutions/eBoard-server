import { IsString, IsOptional, IsDate, IsArray, IsIn } from 'class-validator';
export class CreateMeetingDto {
  @IsString()
  title: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsDate()
  date: Date;

  @IsArray()
  @IsString({ each: true })
  participants: string[];

  @IsIn(['online', 'in-person'])
  format: 'online' | 'in-person';
}
