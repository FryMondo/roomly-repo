import { z } from 'zod';
import type { Dictionary } from '@/i18n';
import { isValidPhone, normalizePhone, TELEGRAM_PATTERN } from './phone';

const EMAIL_SCHEMA = z.string().email();
const LETTER_REGEX = /[A-Za-zА-Яа-яІіЇїЄєҐґ]/;
const DIGIT_REGEX = /\d/;

export function createLoginSchema(dict: Dictionary) {
  return z.object({
    identifier: z
      .string()
      .trim()
      .min(1, dict.cabinets.auth.identifierInvalid)
      .refine((value) => {
        if (EMAIL_SCHEMA.safeParse(value).success) {
          return true;
        }
        return isValidPhone(normalizePhone(value));
      }, dict.cabinets.auth.identifierInvalid),
    password: z.string().min(1, dict.cabinets.auth.passwordRequired),
  });
}

export function createRegisterSchema(dict: Dictionary) {
  return z
    .object({
      fullName: z
        .string()
        .trim()
        .min(2, dict.cabinets.auth.fullNameRequired)
        .max(80, dict.cabinets.auth.fullNameMax),
      email: z.string().trim().email(dict.cabinets.auth.emailInvalid),
      phone: z
        .string()
        .trim()
        .refine((value) => isValidPhone(normalizePhone(value)), dict.cabinets.auth.phoneInvalid),
      password: z
        .string()
        .min(8, dict.cabinets.auth.passwordMin)
        .refine(
          (value) => LETTER_REGEX.test(value) && DIGIT_REGEX.test(value),
          dict.cabinets.auth.passwordWeak,
        ),
      confirmPassword: z.string().min(1, dict.cabinets.auth.passwordRequired),
    })
    .refine((data) => data.password === data.confirmPassword, {
      path: ['confirmPassword'],
      message: dict.cabinets.auth.passwordMismatch,
    });
}

export function createProfileSchema(dict: Dictionary) {
  return z.object({
    fullName: z
      .string()
      .trim()
      .min(2, dict.cabinets.auth.fullNameRequired)
      .max(80, dict.cabinets.auth.fullNameMax),
    email: z.string().trim().email(dict.cabinets.auth.emailInvalid),
    phone: z
      .string()
      .trim()
      .refine((value) => isValidPhone(normalizePhone(value)), dict.cabinets.auth.phoneInvalid),
    telegram: z
      .string()
      .trim()
      .refine(
        (value) => value === '' || TELEGRAM_PATTERN.test(value),
        dict.cabinets.client.profile.telegramInvalid,
      ),
  });
}

export type LoginFormValues = z.infer<ReturnType<typeof createLoginSchema>>;
export type RegisterFormValues = z.infer<ReturnType<typeof createRegisterSchema>>;
export type ProfileFormValues = z.infer<ReturnType<typeof createProfileSchema>>;
