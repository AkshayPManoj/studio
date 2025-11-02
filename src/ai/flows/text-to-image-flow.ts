'use server';
/**
 * @fileOverview A Genkit flow for generating images from text prompts.
 *
 * This file defines a Genkit flow that uses a text-to-image model to generate
 * an image based on a given text prompt.
 *
 * - textToImage - A function that takes a text prompt and returns a generated image as a data URI.
 * - TextToImageInput - The input type for the textToImage function.
 * - TextToImageOutput - The return type for the textToImage function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const TextToImageInputSchema = z.object({
  prompt: z.string().describe('The text prompt to generate an image from.'),
});
export type TextToImageInput = z.infer<typeof TextToImageInputSchema>;

const TextToImageOutputSchema = z.object({
  image: z
    .string()
    .describe(
      'The generated image as a data URI. Expected format: \'data:<mimetype>;base64,<encoded_data>\'.'
    ),
});
export type TextToImageOutput = z.infer<typeof TextToImageOutputSchema>;

export async function textToImage(
  input: TextToImageInput
): Promise<TextToImageOutput> {
  return textToImageFlow(input);
}

const textToImageFlow = ai.defineFlow(
  {
    name: 'textToImageFlow',
    inputSchema: TextToImageInputSchema,
    outputSchema: TextToImageOutputSchema,
  },
  async ({prompt}) => {
    const {media} = await ai.generate({
      model: 'googleai/imagen-4.0-fast-generate-001',
      prompt,
    });
    const image = media.url;
    return {image};
  }
);
