import { Injectable } from "@nestjs/common";
import { PassportStrategy } from "@nestjs/passport";
import { Strategy, ExtractJwt } from "passport-jwt";

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor() {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: "abcdefghijklmnopqrstuvwxyz012345",
    });
  }

  validate(payload: object) {
    console.log("Inside JWT validate:", payload);
    console.log("Payload type:", typeof payload);
    return payload;
  }
}
