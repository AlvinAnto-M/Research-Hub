import { withRetry } from '../lib/retry.js';
import { summarizePaper } from "../ai/flows/summarize-paper.js";
import { z } from "zod";
const formSchema = z.object({
    paperId: z.string().min(1, "Paper ID is required."),
    title: z.string().min(1, "Title is required."),
});
export async function summarizePaperAction(values) {
    const parsed = formSchema.safeParse(values);
    if (!parsed.success) {
        const issues = parsed.error.issues.map(i => i.message).join(' ');
        return { error: `Invalid input: ${issues}` };
    }
    try {
        const result = await withRetry(() => summarizePaper(parsed.data));
        return { summary: result.summary };
    }
    catch (e) {
        console.error(e);
        return { error: e.message || "An unexpected error occurred while communicating with the AI." };
    }
}
