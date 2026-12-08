import { isApiError } from '@/api/apiError';
import { httpClient } from '@/api/httpClient';
import type { AuthRepository } from '@/services/contracts';
import type { AuthSession, SignInInput, SignUpInput, UpdateProfileInput, User } from '@/types';
import type {
  GatewayAuthSessionResponseDto,
  GatewaySignInDto,
  GatewaySignUpDto,
  GatewayUserResponseDto,
} from './dto';
import { mapUserDto } from './mappers';

export const authApiRepository: AuthRepository = {
  async getMe(): Promise<User | null> {
    try {
      const dto = await httpClient.get<GatewayUserResponseDto>('/users/me');
      return mapUserDto(dto);
    } catch (error) {
      if (isApiError(error) && error.status === 401) {
        return null;
      }
      throw error;
    }
  },

  async signIn(input: SignInInput): Promise<AuthSession> {
    // Gateway cfd773d currently accepts email only; phone login integrates in Phase 6.
    const payload: GatewaySignInDto = {
      email: input.identifier.trim(),
      password: input.password,
    };
    const session = await httpClient.post<GatewayAuthSessionResponseDto>(
      '/auth/sign-in',
      payload,
    );
    const userDto = await httpClient.get<GatewayUserResponseDto>('/users/me');
    return {
      user: mapUserDto(userDto),
      expiresIn: session.expiresIn,
    };
  },

  async signUp(input: SignUpInput): Promise<AuthSession> {
    // Strictly send { email, password } due to Gateway forbidNonWhitelisted: true.
    const payload: GatewaySignUpDto = {
      email: input.email,
      password: input.password,
    };
    const session = await httpClient.post<GatewayAuthSessionResponseDto>(
      '/auth/sign-up',
      payload,
    );
    const userDto = await httpClient.get<GatewayUserResponseDto>('/users/me');
    return {
      user: mapUserDto(userDto),
      expiresIn: session.expiresIn,
    };
  },

  async logout(): Promise<void> {
    await httpClient.post<void>('/auth/logout');
  },

  async updateProfile(input: UpdateProfileInput): Promise<User> {
    // Phase 6 stub: Gateway cfd773d does not yet expose PATCH /users/me.
    const dto = await httpClient.patch<GatewayUserResponseDto>('/users/me', input);
    return mapUserDto(dto);
  },
};
