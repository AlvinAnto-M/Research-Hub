import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });
dotenv.config();
const { initializeApp, getApps } = await import('firebase-admin/app');
const { getAuth } = await import('firebase-admin/auth');
const { createApp } = await import('./app.js');
const { searchPapersAction } = await import('./actions/search-papers.js');
const { summarizePaperAction } = await import('./actions/summarize-paper.js');
const { generateReportFromPdfAction } = await import('./actions/generate-report-from-pdf.js');
const { researchMentorChatAction } = await import('./actions/research-mentor-chat.js');
const { generateBookmarkReportAction } = await import('./actions/generate-bookmark-report.js');
if (!getApps().length) initializeApp({ projectId: process.env.FIREBASE_PROJECT_ID || 'studio-7588161127-b4211' });
const app = createApp({
  verifyToken: token => getAuth().verifyIdToken(token),
  actions: {
    'search-papers': searchPapersAction,
    'summarize-paper': summarizePaperAction,
    'generate-report-from-pdf': generateReportFromPdfAction,
    'research-mentor-chat': researchMentorChatAction,
    'generate-bookmark-report': generateBookmarkReportAction,
  },
});
export default app;
