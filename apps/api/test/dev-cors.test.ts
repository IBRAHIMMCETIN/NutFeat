import { describe, expect, it } from "vitest";
import { isLocalDevOrigin } from "../src/shared/http/dev-cors.js";

describe("isLocalDevOrigin", () => {
  it.each([
    "http://localhost:8081",
    "http://localhost:8082",
    "http://localhost:5173",
    "http://192.168.1.20:8081",
  ])("%s izinlidir", (origin) => expect(isLocalDevOrigin(origin)).toBe(true));
  it.each([undefined, "https://evil.example.com", "http://localhost.evil.com", "http://8.8.8.8:8081"])(
    "%s reddedilir",
    (origin) => expect(isLocalDevOrigin(origin)).toBe(false),
  );
});
