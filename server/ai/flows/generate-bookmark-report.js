/**
 * @fileOverview AI agent to generate a Future Research Report for a bookmarked paper.
 */
import { ai } from '../genkit.js';
import { z } from 'genkit';
const GenerateBookmarkReportInputSchema = z.object({
    title: z.string().describe('The title of the paper.'),
    abstract: z.string().describe('The abstract or summary of the paper.'),
});
const GenerateBookmarkReportOutputSchema = z.object({
    reportContent: z.string().describe('The generated report content based on the future work suggested by the paper.'),
});
export async function generateBookmarkReport(input) {
    return generateBookmarkReportFlow(input);
}
const generateBookmarkReportFlow = ai.defineFlow({
    name: 'generateBookmarkReportFlow',
    inputSchema: GenerateBookmarkReportInputSchema,
    outputSchema: GenerateBookmarkReportOutputSchema,
}, async (input) => {
    const { output } = await ai.generate({
        prompt: `You are an AI research assistant. Your task is to analyze the provided research paper summary.

      PAPER TITLE: ${input.title}
      ABSTRACT: ${input.abstract}

      Based on this abstract, identify any potential paths, unanswered questions, or ideas for **future research**.
      
      Generate a report that **expands on those specific ideas**. 
      
      The report must be **concise and crisp**, focusing only on the most promising research paths. 
      
      It must also be **neatly formatted** using Markdown. Use professional headings for each major future research direction and bullet points to outline potential methodologies and next steps.
      
      Structure the report as follows:
      1. **Executive Summary of Future Potential**
      2. **Specific Future Research Directions** (Expanded with detail)
      3. **Recommended Methodologies**
      
      Focus heavily on being visionary yet intellectually rigorous.`,
        output: { schema: GenerateBookmarkReportOutputSchema },
    });
    return output;
});
