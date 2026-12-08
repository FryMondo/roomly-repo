import type { UserRole } from './role';

export interface User {
  id: string;
  email: string;
  role: UserRole;
  fullName?: string;
  phone?: string;
  telegram?: string;
  isBlocked?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AuthSession {
  user: User;
  expiresIn?: number;
}

export interface SignInInput {
  /** Email address or phone number */
  identifier: string;
  password: string;
}

export interface SignUpInput {
  fullName: string;
  email: string;
  phone: string;
  password: string;
}

export interface UpdateProfileInput {
  fullName: string;
  email: string;
  phone: string;
  telegram?: string;
}
