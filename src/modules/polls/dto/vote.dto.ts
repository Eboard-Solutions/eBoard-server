import { IsUUID, IsNotEmpty } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class VoteDto {
  @ApiProperty({ example: '96d0706f-b468-4fdb-bec5-97e2af633839' })
  @IsUUID()
  @IsNotEmpty()
  pollId: string;

  @ApiProperty({ example: 'fa22750f-b674-4760-b4ee-5c919569996d' })
  @IsUUID()
  @IsNotEmpty()
  optionId: string;
}
