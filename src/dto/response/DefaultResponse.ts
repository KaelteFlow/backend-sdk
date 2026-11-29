import {ValidateNested} from "class-validator";
import {Type} from "class-transformer";
import {JSONSchema} from "class-validator-jsonschema";

export class DefaultEntitiesDto {
    [key: string]: Record<string, any>;
}

export type ClassConstructor<T = any> = new (...args: any[]) => T;

export function CreateResponseDto<T, E = Record<string, any>>(
    ItemDto: ClassConstructor<T>,
    EntitiesDto?: ClassConstructor<E>
) {
    const TargetEntitiesClass = (EntitiesDto || DefaultEntitiesDto) as ClassConstructor<E>;

    class GenericResponseClass {
        @ValidateNested()
        @Type(() => ItemDto)
        @JSONSchema({
            $ref: `#/components/schemas/${ItemDto.name}`
        })
        data!: T;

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
    Object.defineProperty(GenericResponseClass, 'name', {
        value: `${ItemDto.name.replace(/Dto$/g, '')}ResponseDto`,
    });

    return GenericResponseClass;
}