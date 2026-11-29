import {IGeoLocation} from "@kaelteflow/shared";
import {IsLatitude, IsLongitude, IsNumber, IsOptional, IsString} from "class-validator";

export class GeoLocationDto implements IGeoLocation {
    @IsString()
    street!: string;

    @IsString()
    city!: string;

    @IsString()
    state!: string;

    @IsNumber()
    zip!: number;

    @IsString()
    country!: string;

    @IsLongitude()
    @IsOptional()
    longitude?: number;

    @IsLatitude()
    @IsOptional()
    latitude?: number;
}