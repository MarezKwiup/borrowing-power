import { Type } from "class-transformer";
import { IsNotEmpty, IsOptional, IsString, MaxLength, ValidateNested } from "class-validator";
import { ClientInputsDto } from "../../calculator/dto/client-inputs.dto.js";

export class UpdateScenarioDto {
    @IsOptional()
    @IsString({ message: 'Name must be text' })
    @IsNotEmpty({ message: 'Name cannot be empty' })
    @MaxLength(100, { message: 'Name cannot be larger than 100 characters' })
    name?: string;

    @IsOptional()
    @ValidateNested()
    @Type(() => ClientInputsDto)
    inputs?: ClientInputsDto;
}