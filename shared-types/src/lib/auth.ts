import { IsEmail, IsString, MinLength } from 'class-validator';
import { UserDto } from './users';

export class RegisterDto {
  @IsEmail()
  email!: string;

  @IsString()
  @MinLength(8)
  password!: string;
}

export class LoginDto {
  @IsEmail()
  email!: string;

  @IsString()
  password!: string;
}

export type RegisterPayload = Pick<RegisterDto, 'email' | 'password'>;
export type LoginPayload = Pick<LoginDto, 'email' | 'password'>;

export interface AuthResponseDto {
  token: string;
  user: UserDto;
}

