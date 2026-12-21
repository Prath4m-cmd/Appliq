import { LogOut, Mail } from 'lucide-react';
import { useState } from 'react';
import Button from '../components/common/Button.jsx';
import Card from '../components/common/Card.jsx';
import PageHeader from '../components/common/PageHeader.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { formatDate } from '../utils/format.js';

const Row = ({ label, children }) => (
  <div className="flex flex-col gap-0.5 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
    <dt className="text-sm text-muted">{label}</dt>
    <dd className="break-all text-sm text-ink sm:text-right">{children}</dd>
  </div>
);

export default function SettingsPage() {
  const { user, logout } = useAuth();
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  async function onLogout() {
    setBusy(true);
    try { await logout(); } catch { toast.error('Could not sign out cleanly. You have been signed out locally.'); }
  }

  return (
    <>
      <PageHeader title="Settings" description="Your profile and account." />
      <div className="max-w-2xl space-y-6">
        <Card title="Profile">
          <dl className="divide-y divide-line">
            <Row label="Name">{user.name}</Row>
            <Row label="Email">{user.email}</Row>
          </dl>
        </Card>
        <Card title="Account information">
          <dl className="divide-y divide-line">
            <Row label="Member since">{formatDate(user.createdAt)}</Row>
            <Row label="Profile last updated">{formatDate(user.updatedAt)}</Row>
            <Row label="Account ID"><span className="font-mono text-xs text-muted">{user.id}</span></Row>
          </dl>
        </Card>
        <Card title="Integrations">
          <div className="flex items-start gap-3 px-5 py-4">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-line-strong bg-raised text-muted"><Mail size={18} /></div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-medium text-ink">Gmail</p>
                <span className="rounded-full bg-accent/15 px-2 py-0.5 text-xs font-medium text-accent">Coming soon</span>
              </div>
              <p className="mt-0.5 text-[13px] text-muted">Automatic detection of application emails and status updates. Not available yet — nothing is connected to your inbox.</p>
            </div>
          </div>
        </Card>
        <Card title="Session">
          <div className="flex items-center justify-between gap-4 px-5 py-4">
            <p className="text-sm text-muted">Sign out of ApplyTrack on this device.</p>
            <Button variant="secondary" icon={LogOut} loading={busy} onClick={onLogout}>Log out</Button>
          </div>
        </Card>
      </div>
    </>
  );
}
