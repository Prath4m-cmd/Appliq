import { useEffect, useState } from 'react';
import Button from '../common/Button.jsx';
import { Input, Select, Textarea } from '../common/Field.jsx';
import Modal from '../common/Modal.jsx';
import { useCreateApplication, useUpdateApplication } from '../../hooks/useApplications.js';
import { useToast } from '../../context/ToastContext.jsx';
import { EMPLOYMENT_TYPES, STATUSES } from '../../utils/constants.js';
import { isHttpUrl, toDateInput, todayInput } from '../../utils/format.js';
import { allowedStatuses } from '../../utils/statusRules.js';
import { resumeService } from '../../services/resumeService.js';

const blank = () => ({
  company: '',
  role: '',
  location: '',
  employmentType: 'Full-time',
  status: 'Applied',
  appliedDate: todayInput(),
  jobUrl: '',
  jobDescription: '',
  notes: '',
  resumeId: '',
});
const fromApplication = (a) => ({
  company: a.company,
  role: a.role,
  location: a.location || '',
  employmentType: a.employmentType,
  status: a.status,
  appliedDate: toDateInput(a.appliedDate),
  jobUrl: a.jobUrl || '',
  jobDescription: a.jobDescription || '',
  notes: a.notes || '',
  resumeId: a.resumeId || '',
});

function validate(f) {
  const e = {};
  if (!f.company.trim()) e.company = 'Company is required';
  if (!f.role.trim()) e.role = 'Role is required';
  if (f.jobUrl.trim() && !isHttpUrl(f.jobUrl.trim())) e.jobUrl = 'Enter a valid URL starting with http:// or https://';
  if (!f.appliedDate) e.appliedDate = 'Choose the date you applied';
  return e;
}

/** Create (no `application`) or edit (with `application`) in one dialog. */
export default function ApplicationFormModal({ open, onClose, application }) {
  const editing = !!application;
  const toast = useToast();
  const create = useCreateApplication();
  const update = useUpdateApplication();
  const [form, setForm] = useState(blank);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [resumes, setResumes] = useState([]);
  const [resumesLoading, setResumesLoading] = useState(false);
  const pending = create.isPending || update.isPending;

  useEffect(() => {
    if (!open) return;

    setForm(application ? fromApplication(application) : blank());
    setErrors({});
    setFormError('');
    setResumes([]);

    async function fetchResumes() {
      try {
        setResumesLoading(true);
        const data = await resumeService.list();
        setResumes(data);
      } catch (err) {
        setFormError(err.userMessage || 'Failed to load resumes.');
      } finally {
        setResumesLoading(false);
      }
    }

    fetchResumes();
  }, [open, application]);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function onSubmit(e) {
    e.preventDefault();
    const next = validate(form);
    setErrors(next);
    setFormError('');
    if (Object.keys(next).length) return;

    const data = {
      ...form,
      company: form.company.trim(),
      role: form.role.trim(),
      location: form.location.trim(),
      jobUrl: form.jobUrl.trim(),
      resumeId: form.resumeId || null,
    }; try {
      if (editing) await update.mutateAsync({ id: application.id, data });
      else await create.mutateAsync(data);
      toast.success(editing ? 'Application updated' : 'Application added');
      onClose();
    } catch (err) {
      setErrors(err.fieldErrors || {});
      setFormError(err.userMessage);
    }
  }

  const statusOptions = editing ? allowedStatuses(application.status) : STATUSES;

  return (
    <Modal
      open={open}
      onClose={pending ? () => { } : onClose}
      title={editing ? 'Edit application' : 'Add application'}
      description={editing ? `${application.role} at ${application.company}` : 'Track a new job application.'}
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={pending}>Cancel</Button>
          <Button type="submit" form="application-form" loading={pending}>{editing ? 'Save changes' : 'Add application'}</Button>
        </>
      }
    >
      <form id="application-form" onSubmit={onSubmit} noValidate className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {formError && <div role="alert" className="rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-[13px] text-danger sm:col-span-2">{formError}</div>}
        <Input label="Company" autoFocus value={form.company} onChange={set('company')} error={errors.company} maxLength={120} />
        <Input label="Role" value={form.role} onChange={set('role')} error={errors.role} maxLength={120} />
        <Input label="Location" value={form.location} onChange={set('location')} error={errors.location} placeholder="City, country or Remote" maxLength={120} />
        <Select label="Employment type" value={form.employmentType} onChange={set('employmentType')} options={EMPLOYMENT_TYPES} error={errors.employmentType} />
        <Select label="Status" value={form.status} onChange={set('status')} options={statusOptions} error={errors.status} hint={editing && statusOptions.length < STATUSES.length ? 'Rejected and withdrawn applications can only be reopened as Applied.' : undefined} />
        <Input label="Applied date" type="date" value={form.appliedDate} onChange={set('appliedDate')} error={errors.appliedDate} />
        <div className="sm:col-span-2"><Input label="Job URL" type="url" value={form.jobUrl} onChange={set('jobUrl')} error={errors.jobUrl} placeholder="https://" /></div>
        <div className="sm:col-span-2">
          <Select
            label="Attach resume (optional)"
            value={form.resumeId}
            onChange={set('resumeId')}
            disabled={resumesLoading}
            options={[
              { value: '', label: 'No resume attached' },
              ...resumes.map((resume) => ({
                value: resume.id,
                label: resume.displayName,
              })),
            ]}
            hint={
              resumesLoading
                ? 'Loading your resumes...'
                : resumes.length === 0
                  ? 'No resumes uploaded. Upload one from Resume Vault.'
                  : 'Choose a resume for this application.'
            }
          />
        </div>
        <div className="sm:col-span-2"><Textarea label="Job description" rows={4} value={form.jobDescription} onChange={set('jobDescription')} error={errors.jobDescription} maxLength={10000} /></div>
        <div className="sm:col-span-2"><Textarea label="Notes" rows={3} value={form.notes} onChange={set('notes')} error={errors.notes} maxLength={5000} /></div>
      </form>
    </Modal>
  );
}
