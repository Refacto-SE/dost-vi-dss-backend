import {
  ValidatorConstraint,
  ValidatorConstraintInterface,
  ValidationArguments,
} from "class-validator";

@ValidatorConstraint({ name: "MinLessThanMax", async: false })
export class MinLessThanMaxConstraint implements ValidatorConstraintInterface {
  validate(_: any, args: ValidationArguments) {
    const obj = args.object as {
      minSuccessRate?: number;
      maxSuccessRate?: number;
    };

    if (obj.minSuccessRate !== undefined && obj.maxSuccessRate !== undefined) {
      return obj.minSuccessRate <= obj.maxSuccessRate;
    }

    return true;
  }

  defaultMessage() {
    return "minSuccessRate cannot be greater than maxSuccessRate";
  }
}

@ValidatorConstraint({ name: "DateRangeValid", async: false })
export class DateRangeValidConstraint implements ValidatorConstraintInterface {
  validate(_: any, args: ValidationArguments) {
    const obj = args.object as { dateFrom?: string; dateTo?: string };
    if (obj.dateFrom && obj.dateTo) {
      return new Date(obj.dateFrom) <= new Date(obj.dateTo);
    }
    return true; // valid if one or both are missing
  }

  defaultMessage() {
    return "dateFrom cannot be later than dateTo";
  }
}
