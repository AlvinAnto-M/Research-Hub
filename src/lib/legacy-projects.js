import { z } from 'zod';
const projectSchema = z.object({
  id: z.string().min(1).max(200),
  name: z.string().min(1).max(1000),
  description: z.string().max(50000).optional(),
  lead: z.string().max(1000),
  status: z.enum(['Not Started', 'In Progress', 'On Hold', 'Completed']),
  progress: z.number().min(0).max(100),
  team: z.array(z.string()).default([]),
});
export function parseLegacyProjects(value) {
  return z.array(projectSchema).max(1000).parse(JSON.parse(value));
}
export function legacyProjectId(uid, id) {
  return 'legacy-' + encodeURIComponent(uid) + '-' + encodeURIComponent(id);
}
