import { callApi } from '@/lib/api';
export const researchMentorChatAction = (values) => callApi('/research-mentor-chat', values);
