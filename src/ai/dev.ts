'use server';
/**
 * @fileOverview This file imports and registers all the Genkit flows for the application.
 * It serves as the entry point for Genkit's development and deployment tools.
 */
import { config } from 'dotenv';
config();

import '@/ai/flows/generate-outfit-suggestions.ts';
import '@/ai/flows/analyze-wardrobe-item-flow.ts';
import '@/ai/flows/conversational-stylist-flow.ts';
import '@/ai/flows/text-to-image-flow.ts';
