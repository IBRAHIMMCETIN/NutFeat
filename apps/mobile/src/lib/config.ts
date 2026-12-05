export const config = {
  region: process.env.EXPO_PUBLIC_AWS_REGION ?? "eu-north-1",
  cognitoClientId: process.env.EXPO_PUBLIC_COGNITO_CLIENT_ID ?? "2c86flhtogiu2oh4tjl5sie7pg",
  apiBaseUrl: process.env.EXPO_PUBLIC_API_BASE_URL ?? "http://localhost:3001",
} as const;
