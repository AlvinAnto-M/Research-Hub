import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';

const mocks = vi.hoisted(() => ({
  addProject: vi.fn(), toast: vi.fn(), signIn: vi.fn(), guest: vi.fn(), popup: vi.fn(),
  search: vi.fn(), summarize: vi.fn(), pdf: vi.fn(), chat: vi.fn(), bookmarkReport: vi.fn(),
  addDoc: vi.fn(), deleteDoc: vi.fn(),
  user: { uid: 'test-user', emailVerified: true, email: 'test@example.invalid' },
  bookmarks: [], firestore: {},
}));
vi.mock('@/firebase', () => ({
  useFirebase: () => ({ auth: {}, firestore: mocks.firestore, user: mocks.user, isUserLoading: false }),
  useMemoFirebase: factory => factory(),
  useCollection: () => ({ data: mocks.bookmarks, isLoading: false, error: null }),
}));
vi.mock('firebase/auth', async importOriginal => ({
  ...await importOriginal(), signInWithEmailAndPassword: mocks.signIn,
  signInAnonymously: mocks.guest, signInWithPopup: mocks.popup,
}));
vi.mock('firebase/firestore', () => ({
  collection: vi.fn(() => ({ path: 'bookmarks' })), doc: vi.fn(() => ({ path: 'bookmark' })),
  query: vi.fn(), where: vi.fn(), orderBy: vi.fn(), documentId: vi.fn(),
  onSnapshot: vi.fn(), setDoc: vi.fn(), updateDoc: vi.fn(), getDocs: vi.fn(),
  addDoc: mocks.addDoc, deleteDoc: mocks.deleteDoc, serverTimestamp: () => 'timestamp',
}));
vi.mock('@/hooks/use-toast', () => ({ useToast: () => ({ toast: mocks.toast }), toast: mocks.toast }));
vi.mock('@/actions/search-papers', () => ({ searchPapersAction: mocks.search }));
vi.mock('@/actions/summarize-paper', () => ({ summarizePaperAction: mocks.summarize }));
vi.mock('@/actions/generate-report-from-pdf', () => ({ generateReportFromPdfAction: mocks.pdf }));
vi.mock('@/actions/research-mentor-chat', () => ({ researchMentorChatAction: mocks.chat }));
vi.mock('@/actions/generate-bookmark-report', () => ({ generateBookmarkReportAction: mocks.bookmarkReport }));

import { LoginForm } from '@/components/auth/login-form';
import { NewProjectForm } from '@/components/projects/new-project-form';
import { ProjectContext, ProjectProvider } from '@/context/ProjectContext';
import { collection, onSnapshot, doc, setDoc, updateDoc, deleteDoc } from 'firebase/firestore';
import { renderHook } from '@testing-library/react';
import { ResearchPaperFinder } from '@/components/research/research-paper-finder';
import { ReportGeneratorForm } from '@/components/report/report-generator-form';
import BookmarksPage from '@/app/(dashboard)/bookmarks/page';

function Location() { return <output data-testid="location">{useLocation().pathname}</output>; }
function mount(component) { return render(<MemoryRouter>{component}<Location/></MemoryRouter>); }
beforeEach(() => {
  mocks.user = { uid: 'test-user', emailVerified: true, email: 'test@example.invalid' };
  mocks.bookmarks = [];
  mocks.addProject.mockResolvedValue(true);
  mocks.addDoc.mockResolvedValue({ id: 'bookmark' });
  mocks.deleteDoc.mockResolvedValue(undefined);
  mocks.signIn.mockResolvedValue({});
  mocks.guest.mockResolvedValue({});
  window.HTMLElement.prototype.scrollIntoView = vi.fn();
  global.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
});
afterEach(cleanup);

describe('Project ownership', () => {
  it('reads and writes only inside the signed-in user profile', async () => {
    const ref = { path: 'userProfiles/test-user/projects' };
    collection.mockReturnValueOnce(ref);
    const record = { id: 'project-1', name: 'Pilot' };
    const target = { path: ref.path + '/' + record.id };
    doc.mockReturnValueOnce(target).mockReturnValueOnce(target).mockReturnValueOnce(target);
    const { result } = renderHook(() => React.useContext(ProjectContext), { wrapper: ProjectProvider });
    expect(collection).toHaveBeenCalledWith({}, 'userProfiles', 'test-user', 'projects');
    expect(onSnapshot).toHaveBeenCalledWith(ref, expect.any(Function), expect.any(Function));
    await result.current.addProject(record);
    await result.current.updateProject({ ...record, name: 'Updated' });
    await result.current.removeProject(record.id);
    expect(doc.mock.calls).toEqual(Array(3).fill([ref, record.id]));
    expect(setDoc).toHaveBeenCalledWith(target, record);
    expect(updateDoc).toHaveBeenCalledWith(target, { ...record, name: 'Updated' });
    expect(deleteDoc).toHaveBeenCalledWith(target);
  });
  it.each([{ isAnonymous: true, emailVerified: false }, { isAnonymous: false, emailVerified: false }])('skips restricted reads and writes for %o', async flags => {
    mocks.user = { uid: 'restricted', ...flags };
    const { result } = renderHook(() => React.useContext(ProjectContext), { wrapper: ProjectProvider });
    expect(onSnapshot).not.toHaveBeenCalled();
    expect(await result.current.addProject({ id: '1' })).toBe(false);
    expect(setDoc).not.toHaveBeenCalled();
  });
});

describe('Firebase login', () => {
  it('uses the Google provider without requiring email or password', async () => {
    mocks.user = null;
    mocks.popup.mockResolvedValueOnce({});
    mount(<LoginForm/>);
    fireEvent.click(screen.getByRole('button', { name: 'Continue with Google' }));
    expect(mocks.popup).toHaveBeenCalledWith({}, expect.objectContaining({ providerId: 'google.com' }));
    expect(mocks.signIn).not.toHaveBeenCalled();
    await waitFor(() => expect(screen.getByTestId('location').textContent).toBe('/projects'));
  });
  it('allows retry after cancellation and explains a blocked popup', async () => {
    mocks.user = null;
    mocks.popup.mockRejectedValueOnce({ code: 'auth/popup-closed-by-user' })
      .mockRejectedValueOnce({ code: 'auth/popup-blocked' });
    mount(<LoginForm/>);
    fireEvent.click(screen.getByText('Continue with Google'));
    const retry = await screen.findByText('Continue with Google');
    expect(screen.queryByRole('alert')).toBeNull();
    fireEvent.click(retry);
    expect((await screen.findByRole('alert')).textContent).toContain('Allow pop-ups');
    expect(screen.getByTestId('location').textContent).toBe('/');
    expect(screen.getByText('Sign In').disabled).toBe(false);
  });
  it('submits entered credentials and redirects after success', async () => {
    mocks.user = null;
    mount(<LoginForm/>);
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'test@example.invalid' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'test-password' } });
    fireEvent.click(screen.getByRole('button', { name: 'Sign In', exact: true }));
    await waitFor(() => expect(mocks.signIn).toHaveBeenCalledWith({}, 'test@example.invalid', 'test-password'));
    await waitFor(() => expect(screen.getByTestId('location').textContent).toBe('/projects'));
  });
  it('shows an authentication error without navigating', async () => {
    mocks.user = null;
    mocks.signIn.mockRejectedValueOnce({ code: 'auth/invalid-credential' });
    mount(<LoginForm/>);
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'test@example.invalid' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'wrong' } });
    fireEvent.click(screen.getByRole('button', { name: 'Sign In', exact: true }));
    expect((await screen.findByRole('alert')).textContent).toContain('Sign-in failed');
    expect(screen.getByTestId('location').textContent).toBe('/');
  });
  it('retains Firebase anonymous sign-in as an explicit guest option', async () => {
    mocks.user = null;
    mount(<LoginForm/>);
    fireEvent.click(screen.getByRole('button', { name: 'Continue as guest' }));
    await waitFor(() => expect(mocks.guest).toHaveBeenCalledOnce());
    await waitFor(() => expect(screen.getByTestId('location').textContent).toBe('/projects'));
  });
});

describe('project creation', () => {
  function fill() {
    fireEvent.change(screen.getByLabelText('Project Name'), { target: { value: 'Test project' } });
    fireEvent.change(screen.getByLabelText('Project Description'), { target: { value: 'Research description' } });
    fireEvent.change(screen.getByLabelText('Project Lead'), { target: { value: 'Researcher' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create Project' }));
  }
  it('retains the description and waits for persistence before navigating', async () => {
    mount(<ProjectContext.Provider value={{ addProject: mocks.addProject }}><NewProjectForm/></ProjectContext.Provider>);
    fill();
    await waitFor(() => expect(mocks.addProject).toHaveBeenCalledWith(expect.objectContaining({ name: 'Test project', description: 'Research description', lead: 'Researcher', progress: 0 })));
    await waitFor(() => expect(screen.getByTestId('location').textContent).toBe('/projects'));
  });
  it('does not announce success or navigate when saving fails', async () => {
    mocks.addProject.mockResolvedValueOnce(false);
    mount(<ProjectContext.Provider value={{ addProject: mocks.addProject }}><NewProjectForm/></ProjectContext.Provider>);
    fill();
    await waitFor(() => expect(mocks.addProject).toHaveBeenCalledOnce());
    await waitFor(() => expect(screen.getByRole('button', { name: 'Create Project' }).disabled).toBe(false));
    expect(screen.getByTestId('location').textContent).toBe('/');
    expect(mocks.toast).not.toHaveBeenCalled();
  });
});

it('searches papers, summarizes a selected result, and saves a Firebase bookmark', async () => {
  const paper = { paperId: 'paper-1', title: 'A research paper', authors: [{ name: 'Author' }], url: 'https://example.org/paper', year: 2025 };
  mocks.search.mockResolvedValueOnce({ papers: [paper] });
  mocks.summarize.mockResolvedValueOnce({ summary: 'A concise summary.' });
  mount(<ResearchPaperFinder/>);
  fireEvent.change(screen.getByRole('textbox'), { target: { value: 'research' } });
  fireEvent.submit(screen.getByRole('textbox').closest('form'));
  fireEvent.click(await screen.findByRole('button', { name: 'Summarize' }));
  await screen.findByText('A concise summary.');
  expect(mocks.summarize).toHaveBeenCalledWith({ paperId: 'paper-1', title: 'A research paper' });
  fireEvent.click(screen.getByRole('button', { name: 'Save Paper' }));
  await waitFor(() => expect(mocks.addDoc).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ paperId: 'paper-1', authors: ['Author'] })));
});

it('shows failed search feedback and returns to an interactive form', async () => {
  mocks.search.mockResolvedValueOnce({ error: 'Upstream unavailable' });
  mount(<ResearchPaperFinder/>);
  fireEvent.change(screen.getByRole('textbox'), { target: { value: 'research' } });
  fireEvent.submit(screen.getByRole('textbox').closest('form'));
  await waitFor(() => expect(mocks.toast).toHaveBeenCalledWith(expect.objectContaining({ description: 'Upstream unavailable' })));
  expect(screen.getByRole('textbox').disabled).toBe(false);
});

it('generates a report from a PDF and sends mentor follow-up context', async () => {
  mocks.pdf.mockResolvedValueOnce({ report: 'Future research report.' });
  mocks.chat.mockResolvedValueOnce({ response: 'Compare baseline metrics.' });
  mount(<ReportGeneratorForm/>);
  const file = new File(['%PDF-1.7\nFixture'], 'paper.pdf', { type: 'application/pdf' });
  fireEvent.change(screen.getByLabelText('Research Paper (PDF)'), { target: { files: [file] } });
  fireEvent.click(screen.getByRole('button', { name: 'Generate Future Work Report' }));
  await screen.findByText('Future research report.');
  expect(mocks.pdf).toHaveBeenCalledWith({ pdfDataUri: expect.stringMatching(/^data:application\/pdf;base64,/) });
  const chat = screen.getByPlaceholderText('Ask the mentor a follow-up...');
  fireEvent.change(chat, { target: { value: 'How should I evaluate it?' } });
  fireEvent.keyDown(chat, { key: 'Enter' });
  await screen.findByText('Compare baseline metrics.');
  expect(mocks.chat).toHaveBeenCalledWith({ reportContext: 'Future research report.', userQuery: 'How should I evaluate it?', history: [] });
});

it('renders existing bookmarks and deletes the selected paper', async () => {
  mocks.bookmarks = [{ id: 'saved-1', paperId: 'paper-1', title: 'Saved research paper', authors: ['Author'], url: 'https://example.org' }];
  mount(<BookmarksPage/>);
  expect(screen.getByText('Saved research paper')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Delete saved paper' }));
  await waitFor(() => expect(mocks.deleteDoc).toHaveBeenCalledOnce());
});
