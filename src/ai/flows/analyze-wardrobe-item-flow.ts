'use server';
/**
 * @fileOverview An AI flow for analyzing a wardrobe item image.
 *
 * - analyzeWardrobeItem - A function that analyzes an image and extracts fashion-related details.
 * - AnalyzeWardrobeItemInput - The input type for the analysis function.
 * - AnalyzeWardrobeItemOutput - The return type for the analysis function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const AnalyzeWardrobeItemInputSchema = z.object({
  photoDataUri: z
    .string()
    .describe(
      "A photo of a single clothing item, as a data URI that must include a MIME type and use Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'."
    ),
});
export type AnalyzeWardrobeItemInput = z.infer<
  typeof AnalyzeWardrobeItemInputSchema
>;

const AnalyzeWardrobeItemOutputSchema = z.object({
  category: z
    .string()
    .describe('The category of the clothing item (e.g., Shirt, Pants, Shoes, Dress, etc.).'),
  color: z.string().describe('The dominant color of the clothing item.'),
  pattern: z.string().describe('The pattern of the clothing item (e.g., Solid, Striped, Plaid, Floral).'),
});
export type AnalyzeWardrobeItemOutput = z.infer<
  typeof AnalyzeWardrobeItemOutputSchema
>;

export async function analyzeWardrobeItem(
  input: AnalyzeWardrobeItemInput
): Promise<AnalyzeWardrobeItemOutput> {
  return analyzeWardrobeItemFlow(input);
}

const prompt = ai.definePrompt({
  name: 'analyzeWardrobeItemPrompt',
  input: { schema: AnalyzeWardrobeItemInputSchema },
  output: { schema: AnalyzeWardrobeItemOutputSchema },
  prompt: `You are an expert fashion AI. Analyze the following image of a clothing item.

Your task is to identify and extract the following features:
1.  **Category**: What type of clothing is it? (e.g., T-Shirt, Jeans, Sneaker, Handbag)
2.  **Color**: What is the primary, dominant color of the item?
3.  **Pattern**: Describe the pattern. Use "Solid" if there is no discernible pattern.

Return the result in the specified JSON format.

Image to analyze: {{media url=photoDataUri}}`,
});

const analyzeWardrobeItemFlow = ai.defineFlow(
  {
    name: 'analyzeWardrobeItemFlow',
    inputSchema: AnalyzeWardrobeItemInputSchema,
    outputSchema: AnalyzeWardrobeItemOutputSchema,
  },
  async (input) => {
    const { output } = await prompt(input);
    return output!;
  }
);
