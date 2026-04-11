import { Injectable } from "@nestjs/common";
import * as bcrypt from "bcrypt";
import { randomInt } from "crypto";

@Injectable()
export class UserPasswordHelperService {
  async hashPassword(password: string) {
    return bcrypt.hash(password, 10);
  }

  async comparePassword(plainPassword: string, passwordHash: string) {
    return bcrypt.compare(plainPassword, passwordHash);
  }

  generateTemporaryPassword(length: number = 12) {
    const uppercase = "ABCDEFGHJKLMNPQRSTUVWXYZ";
    const lowercase = "abcdefghijkmnopqrstuvwxyz";
    const numbers = "23456789";
    const symbols = "!@#$%^&*";
    const allChars = `${uppercase}${lowercase}${numbers}${symbols}`;

    const requiredChars = [
      uppercase[randomInt(uppercase.length)],
      lowercase[randomInt(lowercase.length)],
      numbers[randomInt(numbers.length)],
      symbols[randomInt(symbols.length)],
    ];

    const remaining = Array.from({ length: Math.max(length - 4, 0) }, () => {
      return allChars[randomInt(allChars.length)];
    });

    const passwordChars = [...requiredChars, ...remaining];

    for (let i = passwordChars.length - 1; i > 0; i -= 1) {
      const j = randomInt(i + 1);
      [passwordChars[i], passwordChars[j]] = [
        passwordChars[j],
        passwordChars[i],
      ];
    }

    return passwordChars.join("");
  }
}
