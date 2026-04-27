import { z } from "zod";

const create = z.object({
  body: z.object({
    title: z.string({ required_error: "Title is required." }).min(5),
    description: z.string({ required_error: "Description is required." }).min(20),
    rent: z.coerce.number({ required_error: "Rent is required." }).positive(),
    propertyType: z.enum(["APARTMENT", "HOUSE", "SUBLET", "ROOM"], {
      required_error: "Property type is required.",
    }),
    propertyFor: z.enum(["FAMILY", "BACHELOR", "ANY"]).optional(),
    bedrooms: z.coerce.number().int().min(0).default(1),
    bathrooms: z.coerce.number().int().min(0).default(1),
    area: z.coerce.number().positive().optional(),
    floor: z.coerce.number().int().optional(),
    isFurnished: z.coerce.boolean().optional(),
    location: z.string({ required_error: "Location is required." }),
    area_name: z.string({ required_error: "Area name is required." }),
    city: z.string().optional(),
    latitude: z.coerce.number().optional(),
    longitude: z.coerce.number().optional(),
    // Amenities — coerce string "true"/"false" from multipart form
    hasWifi: z.coerce.boolean().optional(),
    hasGas: z.coerce.boolean().optional(),
    hasLift: z.coerce.boolean().optional(),
    hasParking: z.coerce.boolean().optional(),
    hasGenerator: z.coerce.boolean().optional(),
    has24HWater: z.coerce.boolean().optional(),
    hasSecurity: z.coerce.boolean().optional(),
    hasGym: z.coerce.boolean().optional(),
    hasRooftop: z.coerce.boolean().optional(),
    availableFrom: z.string().optional(),
  }),
});

const update = z.object({
  body: z.object({
    title: z.string().min(5).optional(),
    description: z.string().min(20).optional(),
    rent: z.coerce.number().positive().optional(),
    propertyType: z.enum(["APARTMENT", "HOUSE", "SUBLET", "ROOM"]).optional(),
    propertyFor: z.enum(["FAMILY", "BACHELOR", "ANY"]).optional(),
    bedrooms: z.coerce.number().int().min(0).optional(),
    bathrooms: z.coerce.number().int().min(0).optional(),
    area: z.coerce.number().positive().optional(),
    floor: z.coerce.number().int().optional(),
    isFurnished: z.coerce.boolean().optional(),
    location: z.string().optional(),
    area_name: z.string().optional(),
    city: z.string().optional(),
    latitude: z.coerce.number().optional(),
    longitude: z.coerce.number().optional(),
    hasWifi: z.coerce.boolean().optional(),
    hasGas: z.coerce.boolean().optional(),
    hasLift: z.coerce.boolean().optional(),
    hasParking: z.coerce.boolean().optional(),
    hasGenerator: z.coerce.boolean().optional(),
    has24HWater: z.coerce.boolean().optional(),
    hasSecurity: z.coerce.boolean().optional(),
    hasGym: z.coerce.boolean().optional(),
    hasRooftop: z.coerce.boolean().optional(),
    status: z.enum(["AVAILABLE", "PENDING", "RENTED"]).optional(),
    availableFrom: z.string().optional(),
  }),
  params: z.object({ id: z.string() }),
});

const updateStatus = z.object({
  body: z.object({
    status: z.enum(["AVAILABLE", "PENDING", "RENTED", "EXPIRED"]),
  }),
  params: z.object({ id: z.string() }),
});

const getAll = z.object({
  query: z.object({
    search: z.string().optional(),
    area_name: z.string().optional(),
    city: z.string().optional(),
    propertyType: z.enum(["APARTMENT", "HOUSE", "SUBLET", "ROOM"]).optional(),
    propertyFor: z.enum(["FAMILY", "BACHELOR", "ANY"]).optional(),
    minRent: z.coerce.number().optional(),
    maxRent: z.coerce.number().optional(),
    bedrooms: z.coerce.number().optional(),
    bathrooms: z.coerce.number().optional(),
    isFurnished: z.string().optional(),
    hasWifi: z.string().optional(),
    hasGas: z.string().optional(),
    hasLift: z.string().optional(),
    hasParking: z.string().optional(),
    hasGenerator: z.string().optional(),
    status: z.enum(["AVAILABLE", "PENDING", "RENTED", "EXPIRED"]).optional(),
    page: z.string().optional(),
    limit: z.string().optional(),
    sortBy: z.string().optional(),
    sortOrder: z.enum(["asc", "desc"]).optional(),
  }),
});

export const ListingValidation = { create, update, updateStatus, getAll };
