function isValidJWT(token: string): boolean {
  return /^eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(token);
}

export function validateServerEnv(): void {
  const errors: string[] = [];

  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) {
    errors.push('NEXT_PUBLIC_SUPABASE_URL is required');
  } else if (!process.env.NEXT_PUBLIC_SUPABASE_URL.startsWith('https://')) {
    errors.push('NEXT_PUBLIC_SUPABASE_URL must be a valid HTTPS URL');
  }

  if (!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    errors.push('NEXT_PUBLIC_SUPABASE_ANON_KEY is required');
  } else if (!isValidJWT(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)) {
    errors.push('NEXT_PUBLIC_SUPABASE_ANON_KEY must be a valid JWT token (starts with eyJ...)');
  }

  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    errors.push('SUPABASE_SERVICE_ROLE_KEY is required');
  } else if (!isValidJWT(process.env.SUPABASE_SERVICE_ROLE_KEY)) {
    errors.push('SUPABASE_SERVICE_ROLE_KEY must be a valid JWT token (starts with eyJ...)');
  }

  if (process.env.NODE_ENV === 'production' && !process.env.CRON_SECRET) {
    errors.push('CRON_SECRET is required in production');
  }

  if (process.env.CRON_SECRET && process.env.CRON_SECRET.length < 16) {
    errors.push('CRON_SECRET must be at least 16 characters');
  }

  if (process.env.GEMINI_API_KEY) {
    console.log('[ENV] ✅ GEMINI_API_KEY detected - AI mode enabled');
  } else {
    console.warn('[ENV] ⚠️  GEMINI_API_KEY not set - will use local fallback mode');
  }

  if (errors.length > 0) {
    throw new Error(
      `[ENV VALIDATION FAILED]\n\n${errors.map((e, i) => `  ${i + 1}. ${e}`).join('\n')}\n\n` +
      `Please check your .env.local file and fix the issues above.\n` +
      `Refer to .env.example for the correct format.\n`
    );
  }

  console.log('[ENV] ✅ All required server environment variables are valid');
}

export function requireEnv(key: string): string {
  const value = process.env[key];
  if (!value) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
}

export function getEnv(key: string, defaultValue: string): string {
  return process.env[key] || defaultValue;
}

export function isDevelopment(): boolean {
  return process.env.NODE_ENV === 'development';
}

export function isProduction(): boolean {
  return process.env.NODE_ENV === 'production';
}