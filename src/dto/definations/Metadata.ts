import {IsDate, IsOptional, IsString} from "class-validator";
import {IMetadata} from "@kaelteflow/shared";

export class MetadataDto implements IMetadata {
    @IsOptional()
    @IsString()
    manufacturer?: string;

    @IsOptional()
    @IsDate()
    manufacturingDate?: Date;

    @IsOptional()
    @IsString()
    model?: string;

    @IsOptional()
    @IsString()
    serialNumber?: string;

    /*
    TODO: Complete dynamic details
    @IsOptional()
    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => DynamicFieldGroupDto)*/
    dynamicDetails!: unknown[];
}