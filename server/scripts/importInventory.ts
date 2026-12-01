/**
 * Optional business-owner CLI import script.
 * Usage: npx tsx server/scripts/importInventory.ts --file ./my-real-inventory.json
 *
 * Reads real locations, cars, policies, and FAQs from a JSON file supplied by the
 * business owner and inserts them into MongoDB (or local persistent store).
 * Contains zero hardcoded fake/mock data.
 */
import fs from 'node:fs';
import path from 'node:path';
import { connectDB } from '../config/db';
import { dataStore } from '../services/dataStore';

async function main() {
  const fileFlagIdx = process.argv.indexOf('--file');
  const filePath = fileFlagIdx !== -1 ? process.argv[fileFlagIdx + 1] : '';

  if (!filePath) {
    console.error('Please pass a JSON file path: npx tsx server/scripts/importInventory.ts --file ./data.json');
    process.exit(1);
  }

  const resolved = path.resolve(process.cwd(), filePath);
  if (!fs.existsSync(resolved)) {
    console.error(`File not found: ${resolved}`);
    process.exit(1);
  }

  const payload = JSON.parse(fs.readFileSync(resolved, 'utf8')) as {
    locations?: Array<{
      name: string;
      city: string;
      address: string;
      phone: string;
      hours: string;
      pickupInstructions?: string;
      isAirport?: boolean;
    }>;
    cars?: Array<{
      name: string;
      brand: string;
      category: 'Sedan' | 'SUV' | 'Hatchback' | 'Luxury' | 'Electric' | 'Van';
      seats: number;
      transmission: 'Automatic' | 'Manual';
      fuelType: 'Petrol' | 'Diesel' | 'Electric' | 'Hybrid';
      pricePerDay: number;
      currency?: string;
      depositAmount: number;
      mileageLimitKmPerDay?: number;
      extraKmFee?: number;
      locationCity: string;
      imageUrl?: string;
      availableCount?: number;
      features?: string[];
    }>;
    policies?: Array<{
      title: string;
      category:
        | 'documents'
        | 'age'
        | 'insurance'
        | 'fuel_mileage'
        | 'cancellation'
        | 'late_return'
        | 'payment'
        | 'damage'
        | 'loyalty'
        | 'general';
      summary: string;
      details: string;
    }>;
    faqs?: Array<{
      question: string;
      answer: string;
      category: string;
      tags?: string[];
    }>;
  };

  const { mode } = await connectDB();
  console.log(`Connected via ${mode}`);

  const cityToLocId = new Map<string, string>();
  const existingLocs = await dataStore.listLocations();
  for (const loc of existingLocs) {
    cityToLocId.set(loc.city.toLowerCase(), loc._id);
  }

  for (const loc of payload.locations || []) {
    const created = await dataStore.createLocation({
      name: loc.name,
      city: loc.city,
      address: loc.address,
      phone: loc.phone,
      hours: loc.hours,
      pickupInstructions: loc.pickupInstructions || '',
      isAirport: Boolean(loc.isAirport),
      isActive: true,
    });
    cityToLocId.set(created.city.toLowerCase(), created._id);
  }

  for (const car of payload.cars || []) {
    const locationId = cityToLocId.get(car.locationCity.toLowerCase()) || Array.from(cityToLocId.values())[0];
    if (!locationId) {
      console.warn(`Skipping car "${car.name}" — no matching location for city "${car.locationCity}".`);
      continue;
    }
    await dataStore.createCar({
      name: car.name,
      brand: car.brand,
      category: car.category,
      seats: car.seats,
      transmission: car.transmission,
      fuelType: car.fuelType,
      pricePerDay: car.pricePerDay,
      currency: car.currency || 'INR',
      depositAmount: car.depositAmount,
      mileageLimitKmPerDay: car.mileageLimitKmPerDay ?? 250,
      extraKmFee: car.extraKmFee ?? 12,
      location: locationId,
      imageUrl: car.imageUrl || '',
      availableCount: car.availableCount ?? 1,
      features: car.features || [],
      isAvailable: (car.availableCount ?? 1) > 0,
    });
  }

  for (const pol of payload.policies || []) {
    await dataStore.createPolicy({
      title: pol.title,
      slug: `${pol.category}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      category: pol.category,
      summary: pol.summary,
      details: pol.details,
      effectiveFrom: new Date().toISOString(),
    });
  }

  for (const faq of payload.faqs || []) {
    await dataStore.createFAQ({
      question: faq.question,
      answer: faq.answer,
      category: faq.category,
      tags: faq.tags || [],
      isPublished: true,
    });
  }

  console.log('Inventory import complete.');
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
