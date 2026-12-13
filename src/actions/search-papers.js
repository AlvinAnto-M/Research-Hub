import { callApi } from '@/lib/api';
export const searchPapersAction = (values) => callApi('/search-papers', values);
