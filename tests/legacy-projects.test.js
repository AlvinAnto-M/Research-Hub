import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseLegacyProjects, legacyProjectId } from '../src/lib/legacy-projects.js';
const project = { id: 'PROJ-1', name: 'Research', lead: 'Researcher', status: 'In Progress', progress: 25, team: ['A'] };
test('legacy projects retain fields while stripping unexpected ownership data', () => {
  assert.deepEqual(parseLegacyProjects(JSON.stringify([{ ...project, projectMembers: { stranger: 'lead' } }])), [project]);
});
test('legacy import rejects malformed data', () => {
  assert.throws(() => parseLegacyProjects('invalid'));
  assert.throws(() => parseLegacyProjects(JSON.stringify([{ ...project, progress: 101 }])));
});
test('legacy import IDs are stable, scoped by user, and safe for document paths', () => {
  assert.equal(legacyProjectId('alice', '1'), legacyProjectId('alice', '1'));
  assert.notEqual(legacyProjectId('alice', '1'), legacyProjectId('bob', '1'));
  assert.ok(!legacyProjectId('alice', 'path/1').includes('/'));
});
