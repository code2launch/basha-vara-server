export const PAGINATION_FIELDS = ["page", "limit", "sortBy", "sortOrder"];

export const USER_ROLES = {
  ADMIN: "ADMIN",
  OWNER: "OWNER",
  TENANT: "TENANT",
} as const;

export const LISTING_STATUS = {
  AVAILABLE: "AVAILABLE",
  PENDING: "PENDING",
  RENTED: "RENTED",
  EXPIRED: "EXPIRED",
} as const;

export const PROPERTY_TYPES = {
  APARTMENT: "APARTMENT",
  HOUSE: "HOUSE",
  SUBLET: "SUBLET",
  ROOM: "ROOM",
} as const;

export const PROPERTY_FOR = {
  FAMILY: "FAMILY",
  BACHELOR: "BACHELOR",
  ANY: "ANY",
} as const;

export const REPORT_REASONS = {
  FRAUD: "FRAUD",
  INCORRECT_INFO: "INCORRECT_INFO",
  DUPLICATE: "DUPLICATE",
  ALREADY_RENTED: "ALREADY_RENTED",
  OTHER: "OTHER",
} as const;

export const REPORT_STATUS = {
  PENDING: "PENDING",
  REVIEWED: "REVIEWED",
  RESOLVED: "RESOLVED",
  DISMISSED: "DISMISSED",
} as const;

export const LISTING_SEARCHABLE_FIELDS = [
  "title",
  "description",
  "area_name",
  "location",
  "city",
];
