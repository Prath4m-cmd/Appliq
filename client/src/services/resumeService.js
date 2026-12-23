
import { api } from './api.js';

export const resumeService = {
    list: async () =>
        (await api.get('/resumes', {
            params: { _t: Date.now() },
        })).data.data.resumes,

    upload: async ({ file, displayName }) => {
        const formData = new FormData();

        formData.append('resume', file);
        formData.append('displayName', displayName);

        return (await api.post('/resumes', formData)).data.data.resume;
    },

    getAccess: async (id) =>
        (await api.get(`/resumes/${id}/access`)).data.data.access,

    remove: async (id) => {
        await api.delete(`/resumes/${id}`);
    },
};
