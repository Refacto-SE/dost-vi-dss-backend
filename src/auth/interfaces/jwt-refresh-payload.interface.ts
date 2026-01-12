export type JwtRefreshPayload = {
  sub: string;
  email: string;
  role: string;
  iat: number;
  exp: number;
  refreshToken: string;
};
