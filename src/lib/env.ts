function requireEnv(key: string): string {
  const val = process.env[key];
  if (!val) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return val;
}

export function getSourceDir(): string {
  return requireEnv("SOURCE_DIR");
}

export function getDestDir(): string {
  return requireEnv("DEST_DIR");
}
