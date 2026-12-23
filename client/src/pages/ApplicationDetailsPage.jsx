import { ArrowLeft, ExternalLink, Pencil, SearchX, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import ApplicationFormModal from '../components/applications/ApplicationFormModal.jsx';
import Timeline from '../components/applications/Timeline.jsx';
import Button from '../components/common/Button.jsx';
import Card from '../components/common/Card.jsx';
import ConfirmDialog from '../components/common/ConfirmDialog.jsx';
import StatusBadge from '../components/common/StatusBadge.jsx';
import { EmptyState, ErrorState, Skeleton, Spinner } from '../components/common/States.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useApplication, useApplicationEvents, useDeleteApplication } from '../hooks/useApplications.js';
import { formatAppliedDate, formatDateTime, isHttpUrl } from '../utils/format.js';
import { resumeService } from '../services/resumeService.js';

function Detail({ label, children }) {
  return (
    <div className="min-w-0">
      <dt className="text-[13px] text-muted">{label}</dt>
      <dd className="mt-0.5 break-words text-sm text-ink">{children || <span className="text-faint">—</span>}</dd>
    </div>
  );
}

export default function ApplicationDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const app = useApplication(id);
  const events = useApplicationEvents(id);
  const del = useDeleteApplication();
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [attachedResume, setAttachedResume] = useState(null);
  const [resumeLoading, setResumeLoading] = useState(false);

  useEffect(() => {
    const resumeId = app.data?.resumeId;

    if (!resumeId) {
      setAttachedResume(null);
      setResumeLoading(false);
      return;
    }

    let cancelled = false;

    async function fetchAttachedResume() {
      try {
        setResumeLoading(true);

        const resumes = await resumeService.list();
        const found = resumes.find((resume) => resume.id === resumeId);

        if (!cancelled) {
          setAttachedResume(found || null);
        }
      } catch {
        if (!cancelled) {
          setAttachedResume(null);
        }
      } finally {
        if (!cancelled) {
          setResumeLoading(false);
        }
      }
    }

    fetchAttachedResume();

    return () => {
      cancelled = true;
    };
  }, [app.data?.resumeId]);

  const back = <Link to="/applications" className="mb-4 inline-flex items-center gap-1.5 text-[13px] text-muted hover:text-ink"><ArrowLeft size={15} /> All applications</Link>;

  if (app.isLoading) return <>{back}<Spinner label="Loading application…" /></>;
  if (app.isError) {
    const notFound = app.error?.response?.status === 404 || app.error?.response?.status === 400;
    return <>{back}<Card>{notFound ? <EmptyState icon={SearchX} title="Application not found" description="It may have been deleted, or the link is incorrect." action={<Link to="/applications"><Button variant="secondary">Back to applications</Button></Link>} /> : <ErrorState message={app.error.userMessage} onRetry={app.refetch} />}</Card></>;
  }

  const a = app.data;

  async function handleResumePreview() {
    try {
      const access = await resumeService.getAccess(attachedResume.id);
      window.open(access.accessUrl, '_blank', 'noopener,noreferrer');
    } catch (err) {
      toast.error(err.userMessage || 'Unable to preview resume.');
    }
  }

  async function handleResumeDownload() {
    try {
      const access = await resumeService.getAccess(attachedResume.id);

      const response = await fetch(access.accessUrl);

      if (!response.ok) {
        throw new Error('Failed to download resume.');
      }

      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);

      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = attachedResume.originalName;

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.URL.revokeObjectURL(blobUrl);
    } catch (err) {
      toast.error(
        err.userMessage || err.message || 'Unable to download resume.'
      );
    }
  }

  async function onDelete() {
    try {
      await del.mutateAsync(a.id);
      toast.success('Application deleted');
      navigate('/applications', { replace: true });
    } catch (err) {
      toast.error(err.userMessage);
      setConfirming(false);
    }
  }

  return (
    <>
      {back}
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="break-words text-xl font-semibold tracking-tight text-ink">{a.company}</h1>
            <StatusBadge status={a.status} />
          </div>
          <p className="mt-0.5 break-words text-sm text-muted">{a.role}</p>
        </div>
        <div className="flex shrink-0 gap-2">
          <Button variant="secondary" icon={Pencil} onClick={() => setEditing(true)}>Edit</Button>
          <Button variant="secondary" icon={Trash2} onClick={() => setConfirming(true)} className="hover:border-danger/50 hover:text-danger">Delete</Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card title="Details">
            <dl className="grid grid-cols-1 gap-x-6 gap-y-4 px-5 py-4 sm:grid-cols-2">
              <Detail label="Company">{a.company}</Detail>
              <Detail label="Position">{a.role}</Detail>
              <Detail label="Location">{a.location}</Detail>
              <Detail label="Employment type">{a.employmentType}</Detail>
              <Detail label="Applied on">{formatAppliedDate(a.appliedDate)}</Detail>
              <Detail label="Current status"><StatusBadge status={a.status} /></Detail>
              <Detail label="Source">{a.source}</Detail>
              <Detail label="Last updated">{formatDateTime(a.updatedAt)}</Detail>
              <div className="sm:col-span-2">
                <Detail label="Job URL">
                  {a.jobUrl && (isHttpUrl(a.jobUrl)
                    ? <a href={a.jobUrl} target="_blank" rel="noopener noreferrer" className="inline-flex max-w-full items-center gap-1.5 text-accent hover:underline"><span className="truncate">{a.jobUrl}</span><ExternalLink size={13} className="shrink-0" /></a>
                    : a.jobUrl)}
                </Detail>
              </div>
            </dl>
          </Card>
          <Card
            title="Attached resume"
            action={
              <Link
                to="/resumes"
                className="text-xs font-medium text-accent hover:underline"
              >
                View all resumes
              </Link>
            }
          >
            <div className="space-y-3 px-5 py-4">
              {resumeLoading ? (
                <p className="text-sm text-muted">Loading attached resume...</p>
              ) : attachedResume ? (
                <>
                  <div>
                    <p className="text-sm font-medium text-ink">
                      {attachedResume.displayName}
                    </p>

                    <p className="mt-1 text-xs text-muted">
                      {attachedResume.format.toUpperCase()} ·{' '}
                      {(attachedResume.bytes / 1024).toFixed(1)} KB
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Button variant="secondary" onClick={handleResumePreview}>
                      Preview
                    </Button>

                    <Button variant="secondary" onClick={handleResumeDownload}>
                      Download
                    </Button>
                  </div>
                </>
              ) : (
                <p className="text-sm text-muted">
                  No resume attached to this application.
                </p>
              )}
            </div>
          </Card>
          <Card title="Notes"><p className="whitespace-pre-wrap break-words px-5 py-4 text-sm leading-relaxed text-ink">{a.notes || <span className="text-faint">No notes yet. Use Edit to add some.</span>}</p></Card>
          <Card title="Job description"><p className="max-h-[28rem] overflow-y-auto whitespace-pre-wrap break-words px-5 py-4 text-sm leading-relaxed text-ink">{a.jobDescription || <span className="text-faint">No job description saved.</span>}</p></Card>
        </div>

        <Card title="Activity timeline" className="h-fit">
          {events.isLoading ? <div className="space-y-4 p-5"><Skeleton className="h-10" /><Skeleton className="h-10" /><Skeleton className="h-10" /></div>
            : events.isError ? <ErrorState message={events.error.userMessage} onRetry={events.refetch} />
              : <Timeline events={events.data} />}
        </Card>
      </div>

      <ApplicationFormModal open={editing} application={a} onClose={() => setEditing(false)} />
      <ConfirmDialog open={confirming} danger title="Delete application?" confirmLabel="Delete" loading={del.isPending} onCancel={() => setConfirming(false)} onConfirm={onDelete}
        message={`This permanently deletes your application for ${a.role} at ${a.company}, including its activity history. This can’t be undone.`} />
    </>
  );
}
