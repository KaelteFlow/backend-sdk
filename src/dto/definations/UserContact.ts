import {IsBoolean, IsMongoId, IsString} from "class-validator";
import {IUserContact} from "@kaelteflow/shared";

export class UserContactDto implements IUserContact {
    @IsString()
    type!: string;

    @IsBoolean()
    primary!: boolean;

    @IsMongoId()
    user!: string;
}