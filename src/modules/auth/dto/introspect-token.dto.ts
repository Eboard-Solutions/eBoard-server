import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty } from 'class-validator';
export class IntrospectTokenDto {
  @ApiProperty({ description: 'The token to be introspected' })
  @IsString()
  @IsNotEmpty()
  token: string;
}
