import { callApi } from '@/lib/api';
export const generateBookmarkReportAction = (values) => callApi('/generate-bookmark-report', values);
