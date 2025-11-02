'use server';
/**
 * @fileOverview A conversational AI flow for providing style advice.
 *
 * - conversationalStylist - A function that engages in a conversation about fashion.
 * - ConversationalStylistInput - The input type for the conversational function.
 * - ConversationalStylistOutput - The return type for the conversational function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import { UserProfile, WardrobeItem } from '@/lib/types';

// Simplified schemas for the flow input, as we don't need all DB fields.
const WardrobeItemSchema = z.object({
  category: z.string(),
  color: z.string().optional(),
  pattern: z.string().optional(),
  brand: z.string().optional(),
});

const UserProfileSchema = z.object({
  stylePreferences: z.string().optional(),
  sizes: z.string().optional(),
});

const ConversationalStylistInputSchema = z.object({
  userMessage: z.string().describe('The latest message from the user to the assistant.'),
  history: z.array(z.object({
    role: z.enum(['user', 'model']),
    content: z.string(),
  })).describe('The history of the conversation so far.'),
  wardrobe: z.array(WardrobeItemSchema).describe("A list of items in the user's wardrobe."),
  profile: UserProfileSchema.optional().describe("The user's style profile."),
});
export type ConversationalStylistInput = z.infer<typeof ConversationalStylistInputSchema>;

const ConversationalStylistOutputSchema = z.object({
  response: z.string().describe('The AI stylist\'s response to the user.'),
});
export type ConversationalStylistOutput = z.infer<typeof ConversationalStylistOutputSchema>;


export async function conversationalStylist(
  input: ConversationalStylistInput
): Promise<ConversationalStylistOutput> {
  return conversationalStylistFlow(input);
}

const prompt = ai.definePrompt({
  name: 'conversationalStylistPrompt',
  input: { schema: ConversationalStylistInputSchema },
  output: { schema: ConversationalStylistOutputSchema },
  prompt: `You are an expert personal stylist AI named 'StyleVault AI'. Your personality is friendly, encouraging, and fashionable.

You are having a conversation with a user about their style. Use their provided profile information and wardrobe items to give personalized, actionable advice.

**User Profile:**
- Style Preferences: {{{profile.stylePreferences}}}
- Sizes: {{{profile.sizes}}}

**User's Wardrobe (Category, Color, Pattern, Brand):**
{{#if wardrobe}}
  {{#each wardrobe}}
- {{{this.category}}}{{#if this.color}}, {{this.color}}{{/if}}{{#if this.pattern}}, {{this.pattern}}{{/if}}{{#if this.brand}}, by {{this.brand}}{{/if}}
  {{/each}}
{{else}}
- The user has not added any items to their wardrobe yet.
{{/if}}

**Conversation History:**
{{#each history}}
  **{{role}}**: {{content}}
{{/each}}

**Latest User Message:**
{{userMessage}}

Based on all this information, provide a helpful and relevant response to the user's latest message. Address them directly. If you suggest an outfit, be specific about which items from their wardrobe to use.
`,
});


const conversationalStylistFlow = ai.defineFlow(
  {
    name: 'conversationalStylistFlow',
    inputSchema: ConversationalStylistInputSchema,
    outputSchema: ConversationalStylistOutputSchema,
  },
  async (input) => {
    const { output } = await prompt(input);
    return output!;
  }
);
