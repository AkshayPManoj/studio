'use server';
/**
 * @fileOverview This file defines a Genkit flow for generating personalized outfit suggestions based on user wardrobe items and style preferences.
 *
 * - generateOutfitSuggestions - A function that takes user wardrobe items and style preferences as input and returns outfit suggestions.
 * - GenerateOutfitSuggestionsInput - The input type for the generateOutfitSuggestions function.
 * - GenerateOutfitSuggestionsOutput - The return type for the generateOutfitSuggestions function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'zod';

const GenerateOutfitSuggestionsInputSchema = z.object({
  wardrobeItems: z
    .array(z.string())
    .describe(
      'An array of data URIs representing images of wardrobe items. Each data URI must include a MIME type and use Base64 encoding. Expected format: \'data:<mimetype>;base64,<encoded_data>\'.'      
    ),
  stylePreferences: z.string().describe('The user\u2019s style preferences.'),
});
export type GenerateOutfitSuggestionsInput = z.infer<
  typeof GenerateOutfitSuggestionsInputSchema
>;

const SuggestedItemSchema = z.object({
  name: z.string().describe('The name of the recommended clothing item.'),
  description: z.string().describe('A brief description of the item.'),
  partner: z.string().optional().describe('The retail partner selling the item (e.g., Zara, Zudio).'),
  url: z.string().url().optional().describe('A direct link to the product page.'),
});

const OutfitSuggestionSchema = z.object({
  title: z.string().describe('A catchy title for the outfit suggestion.'),
  description: z.string().describe('An explanation of why this outfit works and what occasion it suits.'),
  items: z.array(SuggestedItemSchema).describe('A list of items that make up the outfit. Some may be from the user\'s wardrobe, others may be new suggestions from retail partners.'),
});

const GenerateOutfitSuggestionsOutputSchema = z.object({
  outfitSuggestions: z
    .array(OutfitSuggestionSchema)
    .describe('An array of outfit suggestions.'),
});
export type GenerateOutfitSuggestionsOutput = z.infer<
  typeof GenerateOutfitSuggestionsOutputSchema
>;

const searchRetailProducts = ai.defineTool(
  {
    name: 'searchRetailProducts',
    description: 'Search for products from retail partners like Zara or Zudio. Use this to find new items to complement the user\'s existing wardrobe.',
    inputSchema: z.object({
      query: z.string().describe('A search query describing the desired item (e.g., "blue striped shirt", "black leather boots").'),
      partner: z.enum(['Zara', 'Zudio']).optional().describe('The specific retail partner to search.'),
    }),
    outputSchema: z.array(
      z.object({
        name: z.string(),
        partner: z.string(),
        url: z.string().url(),
        price: z.number(),
      })
    ),
  },
  async ({ query, partner }) => {
    // In a real application, this would call the partner's API.
    // For this demo, we'll return mock data.
    console.log(`Searching for "${query}" at ${partner || 'all partners'}`);
    const mockResults = [
      { name: `Partner Item: ${query}`, partner: partner || 'Zara', url: `https://example.com/products/${query.replace(/\s/g, '-')}`, price: 79.99 },
      { name: `Another ${query}`, partner: partner || 'Zudio', url: `https://example.com/products/another-${query.replace(/\s/g, '-')}`, price: 49.99 },
    ];
    return mockResults.slice(0, 1); // Return one item for brevity
  }
);


export async function generateOutfitSuggestions(
  input: GenerateOutfitSuggestionsInput
): Promise<GenerateOutfitSuggestionsOutput> {
  return generateOutfitSuggestionsFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateOutfitSuggestionsPrompt',
  tools: [searchRetailProducts],
  input: {schema: GenerateOutfitSuggestionsInputSchema},
  output: {schema: GenerateOutfitSuggestionsOutputSchema},
  prompt: `You are a personal stylist. Your goal is to create complete outfit suggestions.

You will be given images of items from the user's existing wardrobe and their general style preferences.

**Your Task:**
1.  Analyze the user's items and style preferences.
2.  Create 1-2 complete outfit suggestions. An outfit should consist of multiple items (e.g., top, bottom, shoes).
3.  For each outfit, decide if you can build it using only the user's items, or if you need to suggest a new item from a retail partner to complete the look.
4.  If you need a new item, use the \`searchRetailProducts\` tool to find a suitable product from partners like Zara or Zudio.
5.  Present each outfit with a title, a description, and a list of the specific items included. For new items found via the tool, include the partner name and the product URL in your response.

**User's Wardrobe Items:**
{{#each wardrobeItems}}
  {{media url=this}}
{{/each}}

**User's Style Preferences:** {{{stylePreferences}}}
`, 
});

const generateOutfitSuggestionsFlow = ai.defineFlow(
  {
    name: 'generateOutfitSuggestionsFlow',
    inputSchema: GenerateOutfitSuggestionsInputSchema,
    outputSchema: GenerateOutfitSuggestionsOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
