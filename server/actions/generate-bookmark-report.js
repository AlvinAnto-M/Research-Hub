import { withRetry } from '../lib/retry.js';
import { generateBookmarkReport } from '../ai/flows/generate-bookmark-report.js';
import { getPaper } from '../services/semantic-scholar.js';
import { z } from 'zod';
const schema = z.object({
    paperId: z.string().min(1),
});
export async function generateBookmarkReportAction(values) {
    const parsed = schema.safeParse(values);
    if (!parsed.success)
        return { error: "Invalid paper ID." };
    try {
        // 1. Fetch full details (abstract) from Semantic Scholar
        const paper = await getPaper(parsed.data.paperId);
        if (!paper.abstract) {
            return { error: "This paper does not have an abstract available for analysis. We suggest analyzing a paper with a detailed summary." };
        }
        // 2. Generate the futuristic report
        const result = await withRetry(() => generateBookmarkReport({
            title: paper.title,
            abstract: paper.abstract,
        }));
        return { report: result.reportContent };
    }
    catch (error) {
        console.error("Bookmark report error:", error);
        return { error: error.message || "Failed to generate innovation report." };
    }
}
