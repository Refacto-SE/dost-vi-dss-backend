import {
  AUTH_CONSTANTS,
  getCookieOptions,
  shouldUseSecureCookies,
} from "@/auth/constants/auth.constants";

describe("auth.constants cookie security", () => {
  it("uses non-secure cookies outside production", () => {
    expect(
      shouldUseSecureCookies({
        env: "development",
        apiUrl: "http://172.16.0.10:4000",
      }),
    ).toBe(false);
  });

  it("uses non-secure cookies in production when API URL is HTTP", () => {
    expect(
      shouldUseSecureCookies({
        env: "production",
        apiUrl: "http://172.16.0.10:4000",
      }),
    ).toBe(false);
  });

  it("uses secure cookies in production when API URL is HTTPS", () => {
    expect(
      shouldUseSecureCookies({
        env: "production",
        apiUrl: "https://api.example.com",
      }),
    ).toBe(true);
  });

  it("fails closed to secure cookies in production when API URL is malformed", () => {
    expect(
      shouldUseSecureCookies({
        env: "production",
        apiUrl: "not-a-valid-url",
      }),
    ).toBe(true);
  });

  it("normalizes NODE_ENV casing and whitespace", () => {
    expect(
      shouldUseSecureCookies({
        env: " Production ",
        apiUrl: "https://api.example.com",
      }),
    ).toBe(true);

    expect(
      shouldUseSecureCookies({
        env: " DEV ",
        apiUrl: "https://api.example.com",
      }),
    ).toBe(false);
  });

  it("supports explicit secure override from environment", () => {
    expect(
      shouldUseSecureCookies({
        env: "production",
        apiUrl: "http://172.16.0.10:4000",
        secureOverride: "true",
      }),
    ).toBe(true);

    expect(
      shouldUseSecureCookies({
        env: "production",
        apiUrl: "https://api.example.com",
        secureOverride: "false",
      }),
    ).toBe(false);
  });

  it("returns expected cookie options shape", () => {
    const options = getCookieOptions({
      env: "production",
      apiUrl: "http://172.16.0.10:4000",
    });

    expect(options).toEqual({
      httpOnly: true,
      secure: false,
      sameSite: "lax",
      maxAge: AUTH_CONSTANTS.REFRESH_TOKEN_EXPIRY_MS,
      path: AUTH_CONSTANTS.COOKIE_PATH,
    });
  });
});
