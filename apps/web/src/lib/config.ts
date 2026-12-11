export const config = {
  region: import.meta.env.VITE_AWS_REGION ?? "eu-north-1",
  cognitoClientId: import.meta.env.VITE_COGNITO_CLIENT_ID ?? "2c86flhtogiu2oh4tjl5sie7pg",
  apiBaseUrl:
    import.meta.env.VITE_API_BASE_URL || (typeof window !== "undefined" ? window.location.origin : ""),
  useMock: import.meta.env.VITE_USE_MOCK === "true",
} as const;
