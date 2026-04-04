# Constants Quick Reference Guide

This guide provides a quick overview of all centralized constants in the `dost-vi-dss-backend` project.

## 📍 Location

All constants are located in: `src/common/constants/`

## 📦 Import Usage

```typescript
// Import from the central export point
import {
  ROLES,
  USER_STATUS,
  PROJECT_STATUS,
  RECOMMENDATION_CATEGORY,
  IMPACT_LEVEL,
  SECTION_NAME,
} from "@/common/constants";
```

---

## 🔐 Roles (`roles.constants.ts`)

### Constants

```typescript
ROLES.ADMIN; // "ADMIN"
ROLES.EVALUATOR; // "EVALUATOR"
```

### Helper Arrays

```typescript
ALL_ROLES; // ["ADMIN", "EVALUATOR"]
ADMIN_ONLY; // ["ADMIN"]
EVALUATOR_AND_ADMIN; // ["EVALUATOR", "ADMIN"]
```

### Usage Example

```typescript
// In controllers
@Roles(...ADMIN_ONLY)
@Roles(...EVALUATOR_AND_ADMIN)

// In services
role: { in: [ROLES.ADMIN, ROLES.EVALUATOR] }
where: { role: ROLES.ADMIN }
```

---

## 👤 User Status (`user-status.constants.ts`)

### Constants

```typescript
USER_STATUS.ACTIVE; // "ACTIVE"
USER_STATUS.DEACTIVATED; // "DEACTIVATED"
USER_STATUS.PENDING; // "PENDING"
USER_STATUS.EXPIRED; // "EXPIRED"
```

### Helper Arrays

```typescript
ALL_USER_STATUSES; // ["ACTIVE", "DEACTIVATED", "PENDING", "EXPIRED"]
```

### Usage Example

```typescript
// Status checks
if (user.status === USER_STATUS.EXPIRED) {
  // Handle expired user
}

// Database queries
where: {
  status: USER_STATUS.ACTIVE;
}
data: {
  status: USER_STATUS.PENDING;
}
```

---

## 📊 Project Status (`project-status.constants.ts`)

### Constants

```typescript
PROJECT_STATUS.INPROGRESS; // "INPROGRESS"
PROJECT_STATUS.TERMINATED; // "TERMINATED"
PROJECT_STATUS.GRADUATED; // "GRADUATED"
PROJECT_STATUS.WITHDRAWN; // "WITHDRAWN"
```

### Helper Arrays

```typescript
ALL_PROJECT_STATUSES; // ["INPROGRESS", "TERMINATED", "GRADUATED", "WITHDRAWN"]
```

### Helper Functions

```typescript
/**
 * Determine repayment success based on project status
 * @param status - The project status
 * @returns 1 for GRADUATED, 0 for other statuses
 */
getRepaymentSuccess(status: ProjectStatusType): number
```

### Usage Example

```typescript
// Status checks
if (status !== PROJECT_STATUS.INPROGRESS) {
  // Project is finished
}

// Using helper function
const repaymentSuccess = getRepaymentSuccess(status);

// In DTOs
const defaultCounts = {
  [PROJECT_STATUS.INPROGRESS]: 0,
  [PROJECT_STATUS.GRADUATED]: 0,
  [PROJECT_STATUS.TERMINATED]: 0,
  [PROJECT_STATUS.WITHDRAWN]: 0,
};
```

---

## 💡 Recommendation Categories (`recommendation.constants.ts`)

### Category Constants

```typescript
RECOMMENDATION_CATEGORY.FINANCIAL; // "Financial"
RECOMMENDATION_CATEGORY.TECHNICAL; // "Technical"
RECOMMENDATION_CATEGORY.TEAM; // "Team"
RECOMMENDATION_CATEGORY.MARKET; // "Market"
RECOMMENDATION_CATEGORY.OPERATIONS; // "Operations"
```

### Impact Level Constants

```typescript
IMPACT_LEVEL.CRITICAL; // "Critical Impact"
IMPACT_LEVEL.HIGH; // "High Impact"
IMPACT_LEVEL.MEDIUM; // "Medium Impact"
IMPACT_LEVEL.LOW; // "Low Impact"
```

### Helper Arrays

```typescript
ALL_RECOMMENDATION_CATEGORIES; // ["Financial", "Technical", "Team", "Market", "Operations"]
ALL_IMPACT_LEVELS; // ["Critical Impact", "High Impact", "Medium Impact", "Low Impact"]

// Legacy export (for backward compatibility)
IMPACT_LEVEL_VALUES; // Same as ALL_IMPACT_LEVELS
```

### Usage Example

```typescript
// In validation
@IsIn(ALL_RECOMMENDATION_CATEGORIES)
category!: string;

@IsIn(ALL_IMPACT_LEVELS)
impact_level!: string;

// In code
const recommendation = {
  category: RECOMMENDATION_CATEGORY.TECHNICAL,
  impact_level: IMPACT_LEVEL.CRITICAL,
  // ...
};
```

---

## 📋 Section Names (`section.constants.ts`)

### Constants

```typescript
SECTION_NAME.TECHNICAL_VIABILITY; // "Technical Viability"
SECTION_NAME.FINANCIAL_VIABILITY; // "Financial Viability"
SECTION_NAME.MARKET_POTENTIAL; // "Market Potential"
SECTION_NAME.MANAGEMENT_CAPABILITY; // "Management Capability"
SECTION_NAME.SOCIO_ECONOMIC_IMPACT; // "Socio-Economic Impact"
SECTION_NAME.ENVIRONMENTAL_HEALTH_GENDER; // "Environmental and Health Impact & Gender Sensitivity"
```

### Helper Arrays

```typescript
ALL_SECTION_NAMES; // Array of all section names
```

### Aliases

```typescript
FACTOR_NAME; // Alias for SECTION_NAME (alternative naming)
```

### Usage Example

```typescript
// In validation
@IsIn(ALL_SECTION_NAMES)
section_name!: string;

// In seed files
{
  name: SECTION_NAME.TECHNICAL_VIABILITY,
  description: "...",
}

// In mock services
const section = {
  name: SECTION_NAME.FINANCIAL_VIABILITY,
  // ...
};
```

---

## 🎯 Best Practices

### ✅ DO

- Import constants from `@/common/constants`
- Use spread operator with decorator arrays: `@Roles(...ADMIN_ONLY)`
- Use helper functions when available: `getRepaymentSuccess(status)`
- Use constants for database queries and comparisons

### ❌ DON'T

- Hardcode string values: `"ADMIN"`, `"EXPIRED"`, `"Financial"`
- Create local constant duplicates
- Mix hardcoded strings with constants
- Bypass constants for "quick fixes"

---

## 🔄 Adding New Values

### Example: Adding a new role

1. **Update the constant file:**

```typescript
// src/common/constants/roles.constants.ts
export const ROLES = {
  ADMIN: "ADMIN",
  EVALUATOR: "EVALUATOR",
  VIEWER: "VIEWER", // New role
} as const;
```

2. **Update Prisma schema:**

```prisma
enum Role {
  ADMIN
  EVALUATOR
  VIEWER  // New role
}
```

3. **Run migrations:**

```bash
npx prisma migrate dev
npx prisma generate
```

4. **Use the new constant:**

```typescript
import { ROLES } from '@/common/constants';

@Roles(ROLES.VIEWER)
```

---

## 📚 Related Files

- **Prisma Schema**: `prisma/schema.prisma` - Database enum definitions
- **Generated Types**: `src/generated/prisma/enums` - Auto-generated enum types
- **DTOs**: Various `*.dto.ts` files use these constants for validation

---

## 🐛 Troubleshooting

### Build Errors

If you see TypeScript errors after adding/modifying constants:

1. Run `npm run build` to check for compilation errors
2. Ensure all imports use the correct path: `@/common/constants`
3. Check that Prisma types are up to date: `npx prisma generate`

### Import Errors

If constants are not found:

```typescript
// ❌ Wrong
import { ROLES } from "@/common/constants/roles.constants";

// ✅ Correct
import { ROLES } from "@/common/constants";
```

### Type Mismatches

Ensure Prisma enums match constant values:

- Constants are for runtime usage
- Prisma enums are for database types
- They should always be in sync

---

**Last Updated:** April 4, 2026  
**Version:** 1.0.0
