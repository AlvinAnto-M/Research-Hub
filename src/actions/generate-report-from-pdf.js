import { callApi } from '@/lib/api';
export const generateReportFromPdfAction = (values) => callApi('/generate-report-from-pdf', values);
