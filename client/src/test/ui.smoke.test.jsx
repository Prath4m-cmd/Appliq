import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import App from '../App.jsx';
import { AuthProvider } from '../context/AuthContext.jsx';
import { ToastProvider } from '../context/ToastContext.jsx';
import { installFakeApi, sampleApp } from './fakeApi.js';

function renderApp(route = '/') {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: 0 } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[route]}>
        <ToastProvider><AuthProvider><App /></AuthProvider></ToastProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

beforeEach(() => { document.body.innerHTML = ''; });

describe('auth flow', () => {
  it('redirects anonymous users from a protected route to /login', async () => {
    installFakeApi({ loggedIn: false });
    renderApp('/applications');
    expect(await screen.findByRole('heading', { name: 'Welcome back' })).toBeInTheDocument();
  });

  it('shows an error for invalid credentials and signs in with valid ones', async () => {
    installFakeApi({ loggedIn: false });
    const user = userEvent.setup();
    renderApp('/login');
    await user.type(await screen.findByLabelText('Email'), 'ada@example.com');
    await user.type(screen.getByLabelText('Password'), 'wrongpass1');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password');

    await user.clear(screen.getByLabelText('Password'));
    await user.type(screen.getByLabelText('Password'), 'Passw0rdOK');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByRole('heading', { name: 'Dashboard' })).toBeInTheDocument();
  });

  it('validates the registration form client-side', async () => {
    installFakeApi({ loggedIn: false });
    const user = userEvent.setup();
    renderApp('/register');
    await user.click(await screen.findByRole('button', { name: 'Create account' }));
    expect(await screen.findByText('Name must be at least 2 characters')).toBeInTheDocument();
    expect(screen.getByText('Enter a valid email address')).toBeInTheDocument();
    expect(screen.getByText('Password must be at least 8 characters')).toBeInTheDocument();
  });
});

describe('dashboard', () => {
  it('shows empty states when there are no applications', async () => {
    installFakeApi({ loggedIn: true });
    renderApp('/dashboard');
    expect(await screen.findByText('No applications yet')).toBeInTheDocument();
    expect(screen.getByText('No recent applications')).toBeInTheDocument();
  });

  it('renders stats and recent applications from API data', async () => {
    installFakeApi({ loggedIn: true, apps: [sampleApp(), sampleApp({ id: 'a2', company: 'Globex', status: 'Offer' }), sampleApp({ id: 'a3', company: 'Initech', status: 'Offer' })] });
    renderApp('/dashboard');
    expect(await screen.findByText('Globex')).toBeInTheDocument();
    const offers = screen.getByText('Offers').parentElement.parentElement;
    expect(within(offers).getByText('2')).toBeInTheDocument();
    const total = screen.getByText('Total').parentElement.parentElement;
    expect(within(total).getByText('3')).toBeInTheDocument();
  });
});

describe('applications', () => {
  it('lists, adds (validation + success), and deletes with confirmation', async () => {
    const state = installFakeApi({ loggedIn: true, apps: [sampleApp()] });
    const user = userEvent.setup();
    renderApp('/applications');
    expect((await screen.findAllByRole('link', { name: 'Acme' })).length).toBeGreaterThan(0);

    await user.click(screen.getAllByRole('button', { name: 'Add application' })[0]);
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Add application' }));
    expect(await within(dialog).findByText('Company is required')).toBeInTheDocument();
    expect(within(dialog).getByText('Role is required')).toBeInTheDocument();

    await user.type(within(dialog).getByLabelText('Company'), 'Globex');
    await user.type(within(dialog).getByLabelText('Role'), 'Data Analyst');
    await user.type(within(dialog).getByLabelText('Job URL'), 'javascript:alert(1)');
    await user.click(within(dialog).getByRole('button', { name: 'Add application' }));
    expect(await within(dialog).findByText(/valid URL/)).toBeInTheDocument();
    await user.clear(within(dialog).getByLabelText('Job URL'));
    await user.click(within(dialog).getByRole('button', { name: 'Add application' }));
    expect((await screen.findAllByRole('link', { name: 'Globex' })).length).toBeGreaterThan(0);
    expect(state.apps).toHaveLength(2);

    await user.click(screen.getAllByRole('button', { name: /Delete Data Analyst at Globex/ })[0]);
    const confirm = await screen.findByRole('dialog');
    expect(confirm).toHaveTextContent('permanently deletes');
    expect(state.apps).toHaveLength(2); // nothing deleted before confirming
    await user.click(within(confirm).getByRole('button', { name: 'Delete' }));
    await waitFor(() => expect(state.apps).toHaveLength(1));
  });

  it('shows a "no matches" state with clear-filters when a search finds nothing', async () => {
    installFakeApi({ loggedIn: true, apps: [sampleApp()] });
    const user = userEvent.setup();
    renderApp('/applications');
    await screen.findAllByRole('link', { name: 'Acme' });
    await user.type(screen.getByLabelText('Search applications'), 'zzzz');
    expect(await screen.findByText('No matching applications', {}, { timeout: 3000 })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect((await screen.findAllByRole('link', { name: 'Acme' })).length).toBeGreaterThan(0);
  });

  it('shows application details with a timeline built from events, and a not-found state', async () => {
    installFakeApi({ loggedIn: true, apps: [sampleApp()] });
    renderApp('/applications/a1');
    expect(await screen.findByRole('heading', { name: 'Acme' })).toBeInTheDocument();
    expect(screen.getByText('Referred by Sam')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /acme\.com\/jobs\/1/ })).toHaveAttribute('rel', 'noopener noreferrer');
    expect(await screen.findByText('No activity yet')).toBeInTheDocument(); // fake has no events for the seeded app
  });

  it('shows not-found for an unknown application', async () => {
    installFakeApi({ loggedIn: true });
    renderApp('/applications/nope');
    expect(await screen.findByText('Application not found')).toBeInTheDocument();
  });
});

describe('pipeline', () => {
  it('renders all six columns and moves a card only after confirmation', async () => {
    const state = installFakeApi({ loggedIn: true, apps: [sampleApp(), sampleApp({ id: 'a2', company: 'Globex', status: 'Rejected' })] });
    const user = userEvent.setup();
    renderApp('/pipeline');
    for (const col of ['Applied', 'Under Review', 'Assessment', 'Interview', 'Offer', 'Rejected']) {
      expect(await screen.findByRole('region', { name: `${col} column` })).toBeInTheDocument();
    }
    await user.selectOptions(screen.getByLabelText('Move Acme to another stage'), 'Interview');
    const dialog = await screen.findByRole('dialog');
    expect(dialog).toHaveTextContent('from Applied to Interview');
    expect(state.apps.find((a) => a.id === 'a1').status).toBe('Applied'); // not yet saved
    await user.click(within(dialog).getByRole('button', { name: 'Move to Interview' }));
    await waitFor(() => expect(state.apps.find((a) => a.id === 'a1').status).toBe('Interview'));
    expect(state.calls).toContain('PUT /applications/a1');
    await waitFor(() => expect(within(screen.getByRole('region', { name: 'Interview column' })).getByText('Acme')).toBeInTheDocument());
  });

  it('offers no invalid moves for a rejected application (only reopen as Applied)', async () => {
    installFakeApi({ loggedIn: true, apps: [sampleApp({ status: 'Rejected' })] });
    renderApp('/pipeline');
    const select = await screen.findByLabelText('Move Acme to another stage');
    const options = within(select).getAllByRole('option').map((o) => o.textContent);
    expect(options).toEqual(['Move to…', 'Applied']);
  });
});

describe('settings', () => {
  it('shows profile, a clearly-marked coming-soon Gmail card, and logs out', async () => {
    installFakeApi({ loggedIn: true });
    const user = userEvent.setup();
    renderApp('/settings');
    expect(await screen.findByText('ada@example.com', { selector: 'dd' })).toBeInTheDocument();
    expect(screen.getByText('Coming soon')).toBeInTheDocument();
    await user.click(within(screen.getByRole('main')).getByRole('button', { name: 'Log out' }));
    expect(await screen.findByRole('heading', { name: 'Welcome back' })).toBeInTheDocument();
  });
});
