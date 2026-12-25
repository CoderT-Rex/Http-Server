process.loadEnvFile();

type APIConfig = {
  fileServerHits: number;
  dbURL: string;
};

function envOrThrow(key: string): string {
  const value = process.env[key];
  if (!value?.trim()) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
}

export const config: APIConfig = {
  fileServerHits: 0,
  dbURL: envOrThrow("DB_URL"),
};
