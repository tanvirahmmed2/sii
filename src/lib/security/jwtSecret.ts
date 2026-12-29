import crypto from 'crypto';
import { JWT_SECRET } from '../database/secret';

export type JwtSecretRole =
  | 'admin'
  | 'creator'
  | 'developer'
  | 'learner'
  | 'officer'
  | 'teacher';

const ROLE_ENV_KEYS: Record<JwtSecretRole, string> = {
  admin: 'ADMIN_JWT_SECRET',
  creator: 'CREATOR_JWT_SECRET',
  developer: 'DEVELOPER_JWT_SECRET',
  learner: 'LEARNER_JWT_SECRET',
  officer: 'OFFICER_JWT_SECRET',
  teacher: 'TEACHER_JWT_SECRET',
};

const gJwt = globalThis as typeof globalThis & {
  __cricenDevJwtSecrets?: Partial<Record<JwtSecretRole, string>>;
};

/**
 * Resolves the signing/verification secret for a specific auth role.
 * - Prefers the role-specific env var (e.g. `ADMIN_JWT_SECRET`) if configured.
 * - Falls back to shared `JWT_SECRET` so existing sessions remain valid.
 * - Throws explicitly in production when neither env var is configured.
 * - Generates an ephemeral cryptographically random per-role secret in non-production
 *   so zero predictable literal fallbacks exist anywhere in source control.
 */
export function resolveJwtSecret(role: JwtSecretRole): string {
  const roleEnvName = ROLE_ENV_KEYS[role];
  const roleSpecific = process.env[roleEnvName];
  if (roleSpecific && roleSpecific.trim()) {
    return roleSpecific.trim();
  }

  if (JWT_SECRET && JWT_SECRET.trim()) {
    return JWT_SECRET.trim();
  }

  if (process.env.NODE_ENV === 'production') {
    throw new Error(
      `Missing ${roleEnvName} or JWT_SECRET environment variable in production.`
    );
  }

  if (!gJwt.__cricenDevJwtSecrets) {
    gJwt.__cricenDevJwtSecrets = {};
  }
  if (!gJwt.__cricenDevJwtSecrets[role]) {
    gJwt.__cricenDevJwtSecrets[role] = crypto.randomBytes(32).toString('hex');
  }
  return gJwt.__cricenDevJwtSecrets[role]!;
}
