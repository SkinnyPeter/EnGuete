export interface AuthCredentialsInput {
  email: string;
  password: string;
  name?: string | null;
}

export interface AuthValidationResult {
  data: AuthCredentialsInput | null;
  errors: Record<string, string>;
}

export function validateAuthCredentials(input: unknown): AuthValidationResult {
  const values = input && typeof input === "object" ? input as Record<string, unknown> : {};
  const email = readString(values.email).trim().toLowerCase();
  const password = readString(values.password);
  const name = nullableTrimmedString(values.name);
  const errors: Record<string, string> = {};

  if (!isValidEmail(email)) {
    errors.email = "Enter a valid email address.";
  }

  if (password.length < 8) {
    errors.password = "Password must be at least 8 characters.";
  }

  return {
    data: Object.keys(errors).length > 0
      ? null
      : {
          email,
          name,
          password,
        },
    errors,
  };
}

function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function readString(value: unknown) {
  return typeof value === "string" ? value : "";
}

function nullableTrimmedString(value: unknown) {
  const text = readString(value).trim();
  return text.length > 0 ? text : null;
}
