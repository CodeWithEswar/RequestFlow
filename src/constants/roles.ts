export const USER_ROLES = {
  CREATOR: "Creator",
  REVIEWER: "Reviewer",
} as const;

export type UserRole =
  (typeof USER_ROLES)[keyof typeof USER_ROLES];