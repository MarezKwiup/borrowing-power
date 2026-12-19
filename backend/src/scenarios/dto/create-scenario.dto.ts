import { Type } from "class-transformer";
import { IsNotEmpty, IsString, MaxLength, ValidateNested } from "class-validator";
import { ClientInputsDto } from "../../calculator/dto/client-inputs.dto.js";

export class CreateScenarioDto {
    @IsString({ message: 'Name must be text' })
    @IsNotEmpty({ message: 'Name is required' })
    @MaxLength(100, { message: 'Name cannot be longer than 100 characters' })
    name: string;

    @ValidateNested()
    @Type(() => ClientInputsDto)
    inputs: ClientInputsDto;
}