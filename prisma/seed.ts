import { PrismaClient } from "@prisma/client";
import bcrypt from "bcrypt";

const prisma = new PrismaClient();

async function main() {
  // Seed admin
  const hashedPassword = await bcrypt.hash(
    process.env.ADMIN_PASSWORD || "Admin@1234",
    10
  );

  await prisma.user.upsert({
    where: { phone: process.env.ADMIN_PHONE || "01700000000" },
    update: {},
    create: {
      name: process.env.ADMIN_NAME || "Super Admin",
      phone: process.env.ADMIN_PHONE || "01700000000",
      password: hashedPassword,
      role: "ADMIN",
    },
  });

  console.log("✅ Admin user seeded.");

  // Seed sample owner
  const ownerPwd = await bcrypt.hash("Owner@1234", 10);
  const owner = await prisma.user.upsert({
    where: { phone: "01800000001" },
    update: {},
    create: {
      name: "Rahman",
      phone: "01800000001",
      whatsapp: "01800000001",
      password: ownerPwd,
      role: "OWNER",
    },
  });

  // Seed sample listings
  const listingsData = [
    {
      title: "Spacious 3 Bed Apartment in Dhanmondi",
      description:
        "Beautiful 3 bed apartment with spacious drawing, dining, 2 bathrooms, kitchen, 2 balconies. Well ventilated and lighted. Suitable for family.",
      rent: 25000,
      propertyType: "APARTMENT" as any,
      propertyFor: "FAMILY" as any,
      bedrooms: 3,
      bathrooms: 2,
      area: 1200,
      location: "Dhanmondi 27, Dhaka",
      area_name: "Dhanmondi",
      city: "Dhaka",
      latitude: 23.7461,
      longitude: 90.3742,
      hasWifi: true,
      hasLift: true,
      hasParking: true,
      hasGenerator: true,
      hasGas: true,
      has24HWater: true,
      images: [
        "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?w=800",
        "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=800",
        "https://images.unsplash.com/photo-1484154218962-a197022b5858?w=800",
      ],
      isVerified: true,
      views: 185,
      ownerId: owner.id,
    },
    {
      title: "2 Bed Apartment in Mirpur",
      description:
        "Modern 2 bedroom apartment. Ideal for small family or bachelor group.",
      rent: 18000,
      propertyType: "APARTMENT" as any,
      propertyFor: "FAMILY" as any,
      bedrooms: 2,
      bathrooms: 2,
      area: 900,
      location: "Mirpur 15, Dhaka",
      area_name: "Mirpur",
      city: "Dhaka",
      latitude: 23.8103,
      longitude: 90.3677,
      hasWifi: true,
      hasGas: true,
      images: [
        "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=800",
        "https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?w=800",
      ],
      views: 132,
      ownerId: owner.id,
    },
    {
      title: "1 Bed Room in Dhanmondi",
      description: "Clean and affordable room for bachelor. All utilities included.",
      rent: 16000,
      propertyType: "ROOM" as any,
      propertyFor: "BACHELOR" as any,
      bedrooms: 1,
      bathrooms: 1,
      area: 400,
      location: "Dhanmondi 2, Dhaka",
      area_name: "Dhanmondi",
      city: "Dhaka",
      hasWifi: true,
      images: [
        "https://images.unsplash.com/photo-1555854877-bab0e564b8d5?w=800",
        "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=800",
      ],
      status: "RENTED" as any,
      views: 98,
      ownerId: owner.id,
    },
  ];

  for (const listing of listingsData) {
    await prisma.listing.create({ data: listing });
  }

  console.log("✅ Sample listings seeded.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
