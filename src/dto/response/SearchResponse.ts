import { IsArray, ValidateNested, IsNumber } from 'class-validator';
import { Type } from 'class-transformer';
import { JSONSchema } from 'class-validator-jsonschema';
import {ClassConstructor, DefaultEntitiesDto} from "./DefaultResponse";

export interface ISearchResponse<T> {
    statistics: {
        total: number;
        pages: number;
    };
    data: T[];
    entities: Record<string, any>;
}

export class SearchStatisticsDto {
    @IsNumber()
    total!: number;

    @IsNumber()
    pages!: number;
}

export function CreateSearchResponseDto<T, E extends Record<string, any> = Record<string, any>>(
    ItemDto: ClassConstructor<T>,
    EntitiesDto?: ClassConstructor<E>
) {
    const TargetEntitiesClass = (EntitiesDto || DefaultEntitiesDto) as ClassConstructor<E>;

    class GenericSearchResponseClass implements ISearchResponse<T> {
        @ValidateNested()
        @Type(() => SearchStatisticsDto)
        statistics!: SearchStatisticsDto;

        @IsArray()
        @ValidateNested({ each: true })
        @Type(() => ItemDto)
        @JSONSchema({
            type: 'array',
            items: { $ref: `#/components/schemas/${ItemDto.name}` },
        })
        data!: T[];

        @ValidateNested()
        @Type(() => TargetEntitiesClass)
        @JSONSchema(
            EntitiesDto
                ? { $ref: `#/components/schemas/${TargetEntitiesClass.name}` }
                : { type: 'object', additionalProperties: true }
        )
        entities!: E;
    }

    // Set readable class name dynamically for Swagger schema identification
    Object.defineProperty(GenericSearchResponseClass, 'name', {
        value: `${ItemDto.name.replace(/Dto$/g, '')}SearchResponseDto`,
    });

    return GenericSearchResponseClass;
}