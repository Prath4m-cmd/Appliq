
import { useCallback, useEffect, useRef, useState } from 'react';
import { resumeService } from '../services/resumeService.js';

const MAX_FILE_SIZE = 10 * 1024 * 1024;

export default function ResumeVaultPage() {
    const [resumes, setResumes] = useState([]);
    const [loading, setLoading] = useState(true);
    const [uploading, setUploading] = useState(false);
    const [file, setFile] = useState(null);
    const [displayName, setDisplayName] = useState('');
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    const fileInputRef = useRef(null);

    const fetchResumes = useCallback(async () => {
        try {
            setError('');
            setLoading(true);

            const data = await resumeService.list();
            setResumes(data);
        } catch (err) {
            setError(err.userMessage || 'Failed to load resumes.');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchResumes();
    }, [fetchResumes]);

    const handleFileChange = (event) => {
        const selectedFile = event.target.files?.[0];

        setError('');
        setSuccess('');

        if (!selectedFile) return;

        const extension = selectedFile.name
            .split('.')
            .pop()
            .toLowerCase();

        if (!['pdf', 'docx'].includes(extension)) {
            setFile(null);
            setError('Only PDF and DOCX files are allowed.');
            event.target.value = '';
            return;
        }

        if (selectedFile.size > MAX_FILE_SIZE) {
            setFile(null);
            setError('File size must not exceed 10 MB.');
            event.target.value = '';
            return;
        }

        if (selectedFile.size === 0) {
            setFile(null);
            setError('The selected file is empty.');
            event.target.value = '';
            return;
        }

        setFile(selectedFile);
        setDisplayName((previous) =>
            previous || selectedFile.name.replace(/\.[^/.]+$/, ''),
        );
    };

    const handleUpload = async (event) => {
        event.preventDefault();

        if (!file) {
            setError('Please select a resume file.');
            return;
        }

        if (!displayName.trim()) {
            setError('Please enter a resume name.');
            return;
        }

        if (displayName.trim().length > 120) {
            setError('Resume name cannot exceed 120 characters.');
            return;
        }

        try {
            setUploading(true);
            setError('');
            setSuccess('');

            await resumeService.upload({
                file,
                displayName: displayName.trim(),
            });

            setFile(null);
            setDisplayName('');

            if (fileInputRef.current) {
                fileInputRef.current.value = '';
            }

            setSuccess('Resume uploaded successfully.');
            await fetchResumes();
        } catch (err) {
            setError(err.userMessage || 'Failed to upload resume.');
        } finally {
            setUploading(false);
        }
    };


    const handlePreview = async (resume) => {
        try {
            setError('');

            const access = await resumeService.getAccess(resume.id);

            window.open(access.accessUrl, '_blank', 'noopener,noreferrer');
        } catch (err) {
            setError(err.userMessage || 'Unable to preview resume.');
        }
    };

    const handleDownload = async (resume) => {
        try {
            setError('');

            const access = await resumeService.getAccess(resume.id);

            const response = await fetch(access.accessUrl);

            if (!response.ok) {
                throw new Error('Failed to download resume.');
            }

            const blob = await response.blob();
            const blobUrl = window.URL.createObjectURL(blob);

            const link = document.createElement('a');
            link.href = blobUrl;
            link.download = resume.originalName;
            document.body.appendChild(link);
            link.click();
            link.remove();

            window.URL.revokeObjectURL(blobUrl);
        } catch (err) {
            setError(err.userMessage || err.message || 'Unable to download resume.');
        }
    };

    const handleDelete = async (resume) => {
        const confirmed = window.confirm(
            `Are you sure you want to delete "${resume.displayName}"?`
        );

        if (!confirmed) return;

        try {
            setError('');
            setSuccess('');

            await resumeService.remove(resume.id);

            setSuccess('Resume deleted successfully.');
            await fetchResumes();
        } catch (err) {
            setError(
                err.userMessage || 'Unable to delete resume.'
            );
        }
    };


    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-semibold">Resume Vault</h1>
                <p className="mt-1 text-sm text-gray-500">
                    Manage your resumes in one place.
                </p>
            </div>

            <form
                onSubmit={handleUpload}
                className="space-y-4 rounded-xl border p-5"
            >
                <div>
                    <h2 className="font-semibold">Upload a resume</h2>
                    <p className="mt-1 text-sm text-gray-500">
                        PDF or DOCX files only. Maximum size: 10 MB.
                    </p>
                </div>

                <div>
                    <label
                        htmlFor="resume-file"
                        className="mb-2 block text-sm font-medium"
                    >
                        Choose file
                    </label>

                    <input
                        ref={fileInputRef}
                        id="resume-file"
                        type="file"
                        accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                        onChange={handleFileChange}
                        disabled={uploading}
                        className="block w-full text-sm"
                    />

                    {file && (
                        <p className="mt-2 text-sm text-gray-500">
                            Selected: {file.name} (
                            {(file.size / 1024).toFixed(1)} KB)
                        </p>
                    )}
                </div>

                <div>
                    <label
                        htmlFor="resume-name"
                        className="mb-2 block text-sm font-medium"
                    >
                        Resume name
                    </label>

                    <input
                        id="resume-name"
                        type="text"
                        value={displayName}
                        onChange={(event) => setDisplayName(event.target.value)}
                        maxLength={120}
                        disabled={uploading}
                        placeholder="e.g. Software Engineer Resume"
                        className="w-full rounded-lg border px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500"
                    />
                </div>

                <button
                    type="submit"
                    disabled={uploading || !file}
                    className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                    {uploading ? 'Uploading...' : 'Upload resume'}
                </button>
            </form>

            {error && (
                <div
                    role="alert"
                    className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
                >
                    {error}
                </div>
            )}

            {success && (
                <div
                    role="status"
                    className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700"
                >
                    {success}
                </div>
            )}

            <section className="space-y-3">
                <div>
                    <h2 className="text-lg font-semibold">My resumes</h2>
                    <p className="text-sm text-gray-500">
                        Your uploaded resumes.
                    </p>
                </div>

                {loading && (
                    <p className="text-sm text-gray-500">
                        Loading resumes...
                    </p>
                )}

                {!loading && resumes.length === 0 && (
                    <div className="rounded-xl border border-dashed p-10 text-center">
                        <h3 className="font-medium">
                            No resumes uploaded yet
                        </h3>
                        <p className="mt-2 text-sm text-gray-500">
                            Upload your first resume to get started.
                        </p>
                    </div>
                )}

                {!loading && resumes.length > 0 && (
                    <div className="space-y-3">
                        {resumes.map((resume) => (
                            <div
                                key={resume.id}
                                className="flex items-center justify-between rounded-xl border p-4"
                            >
                                <div>
                                    <h3 className="font-medium">
                                        {resume.displayName}
                                    </h3>
                                    <p className="mt-1 text-sm text-gray-500">
                                        {resume.format.toUpperCase()} ·{' '}
                                        {(resume.bytes / 1024).toFixed(1)} KB
                                    </p>
                                    <p className="mt-1 text-xs text-gray-400">
                                        {new Date(resume.createdAt).toLocaleDateString()}
                                    </p>
                                </div>
                                <div className="mt-3 flex gap-2">
                                    <button
                                        type="button"
                                        onClick={() => handlePreview(resume)}
                                        className="rounded-lg border px-3 py-1.5 text-sm hover:bg-gray-50"
                                    >
                                        Preview
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => handleDownload(resume)}
                                        className="rounded-lg border px-3 py-1.5 text-sm hover:bg-gray-50"
                                    >
                                        Download
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => handleDelete(resume)}
                                        className="rounded-lg border border-red-200 px-3 py-1.5 text-sm text-red-600 hover:bg-red-50"
                                    >
                                        Delete
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </section>
        </div>
    );
}
