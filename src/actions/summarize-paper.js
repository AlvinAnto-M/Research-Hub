import { callApi } from '@/lib/api';
export const summarizePaperAction = (values) => callApi('/summarize-paper', values);
