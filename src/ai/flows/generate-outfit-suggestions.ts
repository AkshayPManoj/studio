'use server';
/**
 * @fileOverview This file defines a Genkit flow for generating personalized outfit suggestions based on user wardrobe items and style preferences.
 *
 * - generateOutfitSuggestions - A function that takes user wardrobe items and style preferences as input and returns outfit suggestions.
 * - GenerateOutfitSuggestionsInput - The input type for the generateOutfitSuggestions function.
 * - GenerateOutfitSuggestionsOutput - The return type for the generateOutfitSuggestions function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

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

const GenerateOutfitSuggestionsOutputSchema = z.object({
  outfitSuggestions: z
    .array(z.string())
    .describe(
      'An array of data URIs representing images of suggested outfits. Each data URI must include a MIME type and use Base64 encoding. Expected format: \'data:<mimetype>;base64,<encoded_data>\'.'      
    ),
  explanation: z.string().describe('An explanation of why the outfits were suggested.'),
});
export type GenerateOutfitSuggestionsOutput = z.infer<
  typeof GenerateOutfitSuggestionsOutputSchema
>;

export async function generateOutfitSuggestions(
  input: GenerateOutfitSuggestionsInput
): Promise<GenerateOutfitSuggestionsOutput> {
  return generateOutfitSuggestionsFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateOutfitSuggestionsPrompt',
  input: {schema: GenerateOutfitSuggestionsInputSchema},
  output: {schema: GenerateOutfitSuggestionsOutputSchema},
  prompt: `You are a personal stylist. Given a user's wardrobe items and style preferences, you will generate outfit suggestions.

Wardrobe Items:
{{#each wardrobeItems}}
  {{media url=this}}
{{/each}}

Style Preferences: {{{stylePreferences}}}

Provide outfit suggestions that incorporate the user's style preferences and explain why each outfit is a good choice. Return the outfits as a list of image data URIs.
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
