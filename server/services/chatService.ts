import {
  FunctionDeclaration,
  GoogleGenAI,
  ThinkingLevel,
  Type,
  type Content,
  type Part,
} from '@google/genai';
import { env } from '../config/env';
import type { IAttachment, IContextMemory, IRichData } from '../models';
import {
  buildSmartSuggestions,
  calculateRentalQuote,
  generateReferenceCode,
} from '../utils/rentalMath';
import {
  dataStore,
  type PlainCar,
  type PlainConversation,
  type PlainMessage,
} from './dataStore';

function getGeminiClient(): GoogleGenAI {
  if (!env.geminiApiKey) {
    throw new Error(
      'GEMINI_API_KEY is not configured on the server. Add your Gemini API key in Settings > Secrets.'
    );
  }
  return new GoogleGenAI({
    apiKey: env.geminiApiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const toolDeclarations: FunctionDeclaration[] = [
  {
    name: 'searchCars',
    description:
      'Search real available rental cars in the DriveNest database by category, city, max daily price, minimum seats, or fuel type.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        category: {
          type: Type.STRING,
          description: 'Car category: Sedan, SUV, Hatchback, Luxury, Electric, or Van.',
        },
        city: {
          type: Type.STRING,
          description: 'Pickup city name to filter by (e.g., Bengaluru, Mumbai, Delhi).',
        },
        maxPricePerDay: {
          type: Type.NUMBER,
          description: 'Maximum daily rental price.',
        },
        seats: {
          type: Type.NUMBER,
          description: 'Minimum number of seats.',
        },
        fuelType: {
          type: Type.STRING,
          description: 'Fuel type: Petrol, Diesel, Electric, or Hybrid.',
        },
      },
    },
  },
  {
    name: 'getLocations',
    description: 'Get real DriveNest pickup and drop-off locations, addresses, hours, and airport desk details.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        city: {
          type: Type.STRING,
          description: 'Optional city filter.',
        },
      },
    },
  },
  {
    name: 'getMyBookings',
    description: 'Fetch the authenticated customer’s real bookings from the database.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        bookingCode: {
          type: Type.STRING,
          description: 'Optional booking code like DN-BK-261130-A1B2C3.',
        },
        status: {
          type: Type.STRING,
          description: 'Optional status filter: confirmed, active, completed, cancelled, modified.',
        },
      },
    },
  },
  {
    name: 'createBooking',
    description:
      'Create a real car rental booking for the authenticated user ONLY after the user confirms the car, pickup date, and return date.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        carId: { type: Type.STRING, description: 'The database _id of the selected car.' },
        pickupLocationId: { type: Type.STRING, description: 'Optional pickup location _id (defaults to the car location).' },
        dropoffLocationId: { type: Type.STRING, description: 'Optional drop-off location _id (defaults to pickup location).' },
        pickupDate: { type: Type.STRING, description: 'ISO date string for pickup (e.g. 2026-12-05).' },
        returnDate: { type: Type.STRING, description: 'ISO date string for return (e.g. 2026-12-08).' },
        insurancePlan: { type: Type.STRING, description: 'Basic or Comprehensive.' },
        notes: { type: Type.STRING, description: 'Optional customer notes.' },
      },
      required: ['carId', 'pickupDate', 'returnDate'],
    },
  },
  {
    name: 'modifyOrCancelBooking',
    description: 'Cancel or extend an existing booking belonging to the authenticated customer.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        bookingCode: { type: Type.STRING, description: 'The booking code to modify or cancel.' },
        action: { type: Type.STRING, description: 'Either "cancel" or "extend".' },
        newReturnDate: { type: Type.STRING, description: 'Required when action is "extend" (ISO date string).' },
        notes: { type: Type.STRING, description: 'Optional reason or note.' },
      },
      required: ['bookingCode', 'action'],
    },
  },
  {
    name: 'getPoliciesAndFAQs',
    description:
      'Search official DriveNest rental policies and FAQs (documents, driving licence, age rules, insurance, fuel & mileage, cancellations, refunds, late return fees, payments, damage, loyalty offers).',
    parameters: {
      type: Type.OBJECT,
      properties: {
        query: { type: Type.STRING, description: 'Keywords to search across policies and FAQs.' },
        category: {
          type: Type.STRING,
          description:
            'Optional category: documents, age, insurance, fuel_mileage, cancellation, late_return, payment, damage, loyalty, general.',
        },
      },
    },
  },
  {
    name: 'createSupportTicket',
    description:
      'Create a support ticket in MongoDB for unresolved issues, damage/accident reports, or when the user asks to talk to a human agent.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        subject: { type: Type.STRING, description: 'Short summary of the issue.' },
        description: { type: Type.STRING, description: 'Full details of the customer issue.' },
        category: {
          type: Type.STRING,
          description: 'One of: booking, payment, damage, accident, policy, human_handoff, other.',
        },
        priority: { type: Type.STRING, description: 'One of: low, medium, high, urgent.' },
        escalateToHuman: {
          type: Type.BOOLEAN,
          description: 'Set true when escalating to a human support specialist.',
        },
      },
      required: ['subject', 'description', 'category'],
    },
  },
  {
    name: 'updateConversationContext',
    description:
      'Remember user preferences mentioned in the chat (pickup city, pickup/return dates, daily budget, car category, preferred language).',
    parameters: {
      type: Type.OBJECT,
      properties: {
        pickupCity: { type: Type.STRING },
        pickupDate: { type: Type.STRING },
        returnDate: { type: Type.STRING },
        budgetPerDay: { type: Type.NUMBER },
        carCategory: { type: Type.STRING },
        language: { type: Type.STRING },
      },
    },
  },
];

function buildSystemInstruction(userName: string, contextMemory: IContextMemory): string {
  const memoryEntries = Object.entries(contextMemory || {})
    .filter(([, v]) => v !== undefined && v !== null && v !== '')
    .map(([k, v]) => `${k}: ${v}`)
    .join(', ');

  return `You are DriveNest Assistant, the official AI customer support concierge for DriveNest Car Rentals.
You are assisting ${userName}.
${memoryEntries ? `Known conversation context: ${memoryEntries}.` : ''}

STRICT GROUNDING & SAFETY RULES:
1. NEVER invent, guess, or fabricate car models, availability, daily prices, deposits, locations, bookings, discounts, or policies.
2. Always call the appropriate database tool(s) (searchCars, getLocations, getMyBookings, getPoliciesAndFAQs, createBooking, modifyOrCancelBooking, createSupportTicket) before answering factual questions about inventory, pricing, bookings, locations, or policies.
3. If the database returns empty results (for example, 0 cars or 0 policies added by the business owner yet), state honestly that no matching records are currently in our system, and offer to create a support ticket or connect the user with a human agent.
4. NEVER expose another user's bookings or personal details.
5. For damage reports, accidents, or breakdowns: stay calm, prioritize safety first (advise moving to a safe spot and calling local emergency services if anyone is hurt), inspect any attached photo if provided, and offer/create an urgent support ticket.
6. When the user asks to "Talk to a human" or needs manual escalation, call createSupportTicket with category="human_handoff" and escalateToHuman=true, and share the ticket code and status.
7. Whenever the user shares preferences (city, dates, budget, car category), call updateConversationContext so you remember them throughout the chat.

ANSWER STYLE (MANDATORY):
- Short, simple, friendly, and easy for any user to understand. Plain language, no technical or corporate jargon.
- Use small paragraphs, bullet points or numbered steps, and **bold** for key facts (prices, dates, fees, booking/ticket codes).
- Structure every reply in 3 concise parts:
  1. Direct answer first.
  2. Clear next step.
  3. Helpful related offer.
- Ask at most ONE clarifying question at a time when needed.
- Match the user's language automatically (English, Hindi, Hinglish, Spanish, French, etc.).`;
}

export interface ToolExecutionContext {
  userId: string;
  conversation: PlainConversation;
  attachments: IAttachment[];
  collectedRichData: IRichData;
  lastIntent: string;
  onStatus?: (msg: string) => void;
}

async function executeToolCall(
  name: string,
  args: Record<string, unknown>,
  ctx: ToolExecutionContext
): Promise<Record<string, unknown>> {
  switch (name) {
    case 'searchCars': {
      ctx.onStatus?.('Searching live vehicle fleet…');
      ctx.lastIntent = 'cars';
      const cars = await dataStore.searchCars({
        category: typeof args.category === 'string' ? args.category : undefined,
        city: typeof args.city === 'string' ? args.city : undefined,
        maxPricePerDay: typeof args.maxPricePerDay === 'number' ? args.maxPricePerDay : undefined,
        seats: typeof args.seats === 'number' ? args.seats : undefined,
        fuelType: typeof args.fuelType === 'string' ? args.fuelType : undefined,
      });
      if (cars.length > 0) {
        ctx.collectedRichData.type = 'cars';
        ctx.collectedRichData.cars = cars.slice(0, 6) as unknown as Record<string, unknown>[];
      }
      return {
        count: cars.length,
        cars: cars.slice(0, 8).map((c) => ({
          id: c._id,
          name: c.name,
          brand: c.brand,
          category: c.category,
          seats: c.seats,
          transmission: c.transmission,
          fuelType: c.fuelType,
          pricePerDay: c.pricePerDay,
          currency: c.currency,
          depositAmount: c.depositAmount,
          mileageLimitKmPerDay: c.mileageLimitKmPerDay,
          extraKmFee: c.extraKmFee,
          availableCount: c.availableCount,
          location: typeof c.location === 'object' ? { id: c.location._id, name: c.location.name, city: c.location.city } : c.location,
          features: c.features,
        })),
      };
    }

    case 'getLocations': {
      ctx.onStatus?.('Checking pickup locations…');
      ctx.lastIntent = 'locations';
      const locations = await dataStore.listLocations(typeof args.city === 'string' ? args.city : undefined);
      if (locations.length > 0 && !ctx.collectedRichData.type) {
        ctx.collectedRichData.type = 'locations';
        ctx.collectedRichData.locations = locations as unknown as Record<string, unknown>[];
      }
      return { count: locations.length, locations };
    }

    case 'getMyBookings': {
      ctx.onStatus?.('Retrieving your bookings…');
      ctx.lastIntent = 'bookings';
      const bookings = await dataStore.listUserBookings(ctx.userId, {
        bookingCode: typeof args.bookingCode === 'string' ? args.bookingCode : undefined,
        status: typeof args.status === 'string' ? args.status : undefined,
      });
      if (bookings.length > 0) {
        ctx.collectedRichData.type = 'bookings';
        ctx.collectedRichData.bookings = bookings.slice(0, 5) as unknown as Record<string, unknown>[];
      }
      return { count: bookings.length, bookings };
    }

    case 'createBooking': {
      ctx.onStatus?.('Creating your reservation…');
      ctx.lastIntent = 'bookings';
      const carId = String(args.carId || '');
      const car: PlainCar | null = await dataStore.findCarById(carId);
      if (!car) {
        return { success: false, error: 'Selected car was not found in the fleet.' };
      }
      if (!car.isAvailable || car.availableCount <= 0) {
        return { success: false, error: `${car.name} is currently unavailable.` };
      }

      const defaultLocId = typeof car.location === 'object' ? car.location._id : car.location;
      const pickupLocationId =
        typeof args.pickupLocationId === 'string' && args.pickupLocationId ? args.pickupLocationId : defaultLocId;
      const dropoffLocationId =
        typeof args.dropoffLocationId === 'string' && args.dropoffLocationId ? args.dropoffLocationId : pickupLocationId;
      const insurancePlan = args.insurancePlan === 'Comprehensive' ? 'Comprehensive' : 'Basic';

      const quote = calculateRentalQuote({
        pricePerDay: car.pricePerDay,
        depositAmount: car.depositAmount,
        pickupDate: String(args.pickupDate),
        returnDate: String(args.returnDate),
        insurancePlan,
      });

      const booking = await dataStore.createBooking({
        bookingCode: generateReferenceCode('DN-BK'),
        user: ctx.userId,
        car: car._id,
        pickupLocation: pickupLocationId,
        dropoffLocation: dropoffLocationId,
        pickupDate: new Date(String(args.pickupDate)).toISOString(),
        returnDate: new Date(String(args.returnDate)).toISOString(),
        totalDays: quote.totalDays,
        totalAmount: quote.totalAmount,
        depositPaid: quote.depositAmount,
        currency: car.currency || 'INR',
        insurancePlan,
        status: 'confirmed',
        notes: typeof args.notes === 'string' ? args.notes : '',
      });

      ctx.collectedRichData.type = 'bookings';
      ctx.collectedRichData.bookings = [booking as unknown as Record<string, unknown>];
      return { success: true, booking, quote };
    }

    case 'modifyOrCancelBooking': {
      ctx.onStatus?.('Updating your booking…');
      ctx.lastIntent = 'bookings';
      const code = String(args.bookingCode || '').trim().toUpperCase();
      const action = args.action === 'extend' ? 'extend' : 'cancel';
      const existingList = await dataStore.listUserBookings(ctx.userId, { bookingCode: code });
      const existing = existingList[0];
      if (!existing) {
        return { success: false, error: `No booking found with code ${code} for your account.` };
      }

      if (action === 'cancel') {
        const updated = await dataStore.updateUserBooking(ctx.userId, code, {
          status: 'cancelled',
          notes: typeof args.notes === 'string' ? args.notes : existing.notes,
        });
        if (updated) {
          ctx.collectedRichData.type = 'bookings';
          ctx.collectedRichData.bookings = [updated as unknown as Record<string, unknown>];
        }
        return { success: true, booking: updated };
      }

      if (!args.newReturnDate || typeof args.newReturnDate !== 'string') {
        return { success: false, error: 'Please provide the new return date to extend the booking.' };
      }
      const carObj = existing.car as PlainCar;
      const quote = calculateRentalQuote({
        pricePerDay: typeof carObj === 'object' ? carObj.pricePerDay : 0,
        depositAmount: existing.depositPaid,
        pickupDate: existing.pickupDate,
        returnDate: args.newReturnDate,
        insurancePlan: existing.insurancePlan,
      });

      const updated = await dataStore.updateUserBooking(ctx.userId, code, {
        status: 'modified',
        returnDate: new Date(args.newReturnDate).toISOString(),
        totalDays: quote.totalDays,
        totalAmount: quote.totalAmount,
        notes: typeof args.notes === 'string' ? args.notes : existing.notes,
      });
      if (updated) {
        ctx.collectedRichData.type = 'bookings';
        ctx.collectedRichData.bookings = [updated as unknown as Record<string, unknown>];
      }
      return { success: true, booking: updated };
    }

    case 'getPoliciesAndFAQs': {
      ctx.onStatus?.('Checking official policies & FAQs…');
      ctx.lastIntent = 'policy';
      const query = typeof args.query === 'string' ? args.query : undefined;
      const category = typeof args.category === 'string' ? args.category : undefined;
      const [policies, faqs] = await Promise.all([
        dataStore.searchPolicies({ query, category }),
        dataStore.searchFAQs({ query, category }),
      ]);
      if (policies.length > 0 && !ctx.collectedRichData.type) {
        ctx.collectedRichData.type = 'policies';
        ctx.collectedRichData.policies = policies.slice(0, 4) as unknown as Record<string, unknown>[];
      }
      return {
        policyCount: policies.length,
        policies: policies.slice(0, 6),
        faqCount: faqs.length,
        faqs: faqs.slice(0, 6),
      };
    }

    case 'createSupportTicket': {
      ctx.onStatus?.('Creating support ticket…');
      ctx.lastIntent = 'ticket';
      const escalate = Boolean(args.escalateToHuman) || args.category === 'human_handoff';
      const allowedCats = ['booking', 'payment', 'damage', 'accident', 'policy', 'human_handoff', 'other'] as const;
      const category = allowedCats.includes(args.category as (typeof allowedCats)[number])
        ? (args.category as (typeof allowedCats)[number])
        : 'other';
      const allowedPriorities = ['low', 'medium', 'high', 'urgent'] as const;
      const priority = allowedPriorities.includes(args.priority as (typeof allowedPriorities)[number])
        ? (args.priority as (typeof allowedPriorities)[number])
        : escalate
          ? 'high'
          : 'medium';

      const ticket = await dataStore.createTicket({
        ticketCode: generateReferenceCode('DN-TK'),
        user: ctx.userId,
        conversation: ctx.conversation._id,
        subject: String(args.subject || 'Customer Support Request'),
        description: String(args.description || ''),
        category,
        priority,
        status: escalate ? 'escalated_human' : 'open',
        escalatedToHuman: escalate,
        damageAttachments: ctx.attachments
          .filter((a) => a.mimeType.startsWith('image/'))
          .map((a) => ({ name: a.name, mimeType: a.mimeType, dataUrl: a.dataUrl })),
        adminNotes: '',
      });

      ctx.collectedRichData.type = 'ticket';
      ctx.collectedRichData.ticket = ticket as unknown as Record<string, unknown>;
      return { success: true, ticket };
    }

    case 'updateConversationContext': {
      const patch: Partial<IContextMemory> = {};
      if (typeof args.pickupCity === 'string') patch.pickupCity = args.pickupCity;
      if (typeof args.pickupDate === 'string') patch.pickupDate = args.pickupDate;
      if (typeof args.returnDate === 'string') patch.returnDate = args.returnDate;
      if (typeof args.budgetPerDay === 'number') patch.budgetPerDay = args.budgetPerDay;
      if (typeof args.carCategory === 'string') patch.carCategory = args.carCategory;
      if (typeof args.language === 'string') patch.language = args.language;
      const updated = await dataStore.updateConversation(ctx.conversation._id, ctx.userId, {
        contextMemory: patch,
      });
      if (updated) {
        ctx.conversation = updated;
      }
      return { saved: true, contextMemory: ctx.conversation.contextMemory };
    }

    default:
      return { error: `Unknown tool: ${name}` };
  }
}

function historyToGeminiContents(
  history: PlainMessage[],
  userText: string,
  attachments: IAttachment[]
): Content[] {
  const contents: Content[] = [];
  const recent = history.slice(-14);

  for (const msg of recent) {
    if (msg.sender === 'system' || msg.isError) continue;
    contents.push({
      role: msg.sender === 'user' ? 'user' : 'model',
      parts: [{ text: msg.content }],
    });
  }

  const userParts: Part[] = [];
  for (const att of attachments) {
    if (att.dataUrl && att.dataUrl.includes(';base64,')) {
      const base64 = att.dataUrl.split(';base64,')[1];
      if (base64) {
        userParts.push({
          inlineData: {
            mimeType: att.mimeType || 'image/jpeg',
            data: base64,
          },
        });
      }
    }
  }
  userParts.push({ text: userText });
  contents.push({ role: 'user', parts: userParts });

  return contents;
}

function isTransientGeminiError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err || '');
  return (
    msg.includes('503') ||
    msg.includes('UNAVAILABLE') ||
    msg.includes('429') ||
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.includes('overloaded') ||
    msg.includes('high demand') ||
    msg.includes('fetch failed') ||
    msg.includes('ECONNRESET')
  );
}

function formatGeminiError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err || '');
  if (raw.includes('GEMINI_API_KEY')) {
    return 'The AI assistant key is not configured on the server yet. Please configure GEMINI_API_KEY in Settings > Secrets.';
  }
  if (raw.includes('PERMISSION_DENIED') || raw.includes('API_KEY_INVALID') || raw.includes('403')) {
    return 'The configured Gemini API key could not be verified. Please check your key in Settings > Secrets.';
  }
  if (raw.includes('503') || raw.includes('UNAVAILABLE') || raw.includes('high demand')) {
    return 'The AI service is temporarily experiencing high demand. Please click Retry in a moment.';
  }
  if (raw.includes('429') || raw.includes('RESOURCE_EXHAUSTED')) {
    return 'The AI service quota limit was reached temporarily. Please wait a few seconds and try again.';
  }
  return 'I could not reach the AI service right now. Please try again in a moment.';
}

async function withRetry<T>(
  operation: () => Promise<T>,
  onRetry?: (attempt: number) => void,
  maxAttempts = 3
): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await operation();
    } catch (err) {
      lastError = err;
      if (!isTransientGeminiError(err) || attempt === maxAttempts) {
        throw new Error(formatGeminiError(err));
      }
      onRetry?.(attempt);
      const backoffMs = 800 * Math.pow(2, attempt - 1);
      await new Promise((resolve) => setTimeout(resolve, backoffMs));
    }
  }
  throw new Error(formatGeminiError(lastError));
}

export async function generateSupportReplyStream(params: {
  userId: string;
  userName: string;
  conversation: PlainConversation;
  history: PlainMessage[];
  userText: string;
  attachments: IAttachment[];
  onStatus: (statusText: string) => void;
  onDelta: (chunkText: string) => void;
}): Promise<{ content: string; richData: IRichData }> {
  const ai = getGeminiClient();
  const model = 'gemini-4-hydrogen';

  const ctx: ToolExecutionContext = {
    userId: params.userId,
    conversation: params.conversation,
    attachments: params.attachments,
    collectedRichData: {},
    lastIntent: params.conversation.contextMemory?.lastIntent || '',
    onStatus: params.onStatus,
  };

  const contents = historyToGeminiContents(params.history, params.userText, params.attachments);
  const systemInstruction = buildSystemInstruction(params.userName, params.conversation.contextMemory || {});

  let finalText = '';
  let toolsExecuted = false;

  for (let turn = 0; turn < 5; turn++) {
    const response = await withRetry(
      () =>
        ai.models.generateContent({
          model,
          contents,
          config: {
            systemInstruction,
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            tools: [{ functionDeclarations: toolDeclarations }],
          },
        }),
      () => params.onStatus('Assistant is busy — retrying automatically…')
    );

    const functionCalls = response.functionCalls;
    if (!functionCalls || functionCalls.length === 0) {
      finalText = (response.text || '').trim();
      break;
    }

    toolsExecuted = true;
    const modelContent = response.candidates?.[0]?.content;
    if (modelContent) {
      contents.push(modelContent);
    }

    const fnResponses: Part[] = [];
    for (const fc of functionCalls) {
      const result = await executeToolCall(
        fc.name || '',
        (fc.args as Record<string, unknown>) || {},
        ctx
      );
      fnResponses.push({
        functionResponse: {
          id: fc.id,
          name: fc.name || '',
          response: result,
        },
      });
    }
    contents.push({ role: 'user', parts: fnResponses });
  }

  if (toolsExecuted && !finalText) {
    params.onStatus('Preparing your answer…');
    const stream = await withRetry(
      () =>
        ai.models.generateContentStream({
          model,
          contents,
          config: {
            systemInstruction,
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          },
        }),
      () => params.onStatus('Reconnecting stream…')
    );
    for await (const chunk of stream) {
      if (chunk.text) {
        finalText += chunk.text;
        params.onDelta(chunk.text);
      }
    }
  } else if (finalText) {
    // Stream the grounded text word-by-word cleanly for smooth typing presentation
    const tokens = finalText.split(/(\s+)/);
    for (let i = 0; i < tokens.length; i += 2) {
      const slice = tokens.slice(i, i + 2).join('');
      if (slice) {
        params.onDelta(slice);
        await new Promise((resolve) => setTimeout(resolve, 14));
      }
    }
  } else {
    finalText =
      'I could not complete that request right now. Would you like me to create a support ticket so a human specialist can help you?';
    params.onDelta(finalText);
  }

  if (ctx.lastIntent) {
    await dataStore.updateConversation(params.conversation._id, params.userId, {
      contextMemory: { lastIntent: ctx.lastIntent },
    });
  }

  ctx.collectedRichData.suggestions = buildSmartSuggestions({
    lastIntent: ctx.lastIntent,
    hasCars: Boolean(ctx.collectedRichData.cars?.length),
    hasBookings: Boolean(ctx.collectedRichData.bookings?.length),
    hasTicket: Boolean(ctx.collectedRichData.ticket),
  });

  return {
    content: finalText.trim(),
    richData: ctx.collectedRichData,
  };
}
