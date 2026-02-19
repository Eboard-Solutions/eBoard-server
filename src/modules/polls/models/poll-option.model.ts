import { ApiProperty } from "@nestjs/swagger";
import { IsArray, IsNotEmpty, IsNumber, IsOptional, IsString } from "class-validator";

export class PollOption {
    @ApiProperty()
    @IsString()
    @IsNotEmpty()
    id: string;

    @ApiProperty()
    @IsString()
    @IsNotEmpty()
    text: string;

    @ApiProperty({ default: 0 })
    @IsOptional()
    @IsNumber()
    votes: number;

    @ApiProperty({ type: [String], default: [] })
    @IsOptional()
    @IsArray()
    @IsString({ each: true })
    voterIds: string[];
}