import type { UserRole } from './role';

export interface User {
  id: string;
  email: string;
  role: UserRole;
  fullName?: string;
  phone?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AuthSession {
  user: User;
  expiresIn?: number;
}

export interface SignInInput {
  email: string;
  password: string;
}

export interface SignUpInput {
  email: string;
  password: string;
  fullName?: string;
}
