import { z } from 'zod';
import { EMPLOYMENT_TYPES, STATUSES } from '../utils/constants.js';
import { isHttpUrl } from '../utils/text.js';
import mongoose from 'mongoose';

const text = (max, label) => z.string().trim().max(max, `${label} must be at most ${max} characters`);

const dateField = z.preprocess(
  (v) => (v === '' || v === null ? undefined : v),
  z.coerce
    .date({ invalid_type_error: 'Enter a valid date' })
    .refine((d) => d.getUTCFullYear() >= 2000 && d.getUTCFullYear() <= 2100, 'Enter a date between 2000 and 2100')
    .optional(),
);

const resumeIdField = z
  .string()
  .refine((id) => mongoose.Types.ObjectId.isValid(id), 'Invalid resume ID')
  .nullable()
  .optional();

const fields = {
  company: z.string({ required_error: 'Company is required' }).trim().min(1, 'Company is required').max(120, 'Company must be at most 120 characters'),
  role: z.string({ required_error: 'Role is required' }).trim().min(1, 'Role is required').max(120, 'Role must be at most 120 characters'),
  resumeId: resumeIdField,
  location: text(120, 'Location').optional(),
  employmentType: z.enum(EMPLOYMENT_TYPES, { message: `Employment type must be one of: ${EMPLOYMENT_TYPES.join(', ')}` }),
  status: z.enum(STATUSES, { message: `Status must be one of: ${STATUSES.join(', ')}` }),
  appliedDate: dateField,
  jobUrl: text(2048, 'Job URL')
    .refine((v) => v === '' || isHttpUrl(v), 'Enter a valid URL starting with http:// or https://')
    .optional(),
  jobDescription: text(10000, 'Job description').optional(),
  notes: text(5000, 'Notes').optional(),
  
};

// Unknown keys (userId, source, _id, ...) are stripped by Zod -> no mass assignment.
export const createApplicationSchema = z.object({
  ...fields,
  employmentType: fields.employmentType.default('Full-time'),
  status: fields.status.default('Applied'),
});

export const updateApplicationSchema = z
  .object(fields)
  .partial()
  .refine((o) => Object.values(o).some((v) => v !== undefined), 'Provide at least one field to update');

export const listApplicationsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(200).default(10),
  q: z.string().trim().max(100).optional(),
  status: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v ? v.split(',').map((s) => s.trim()).filter(Boolean) : []))
    .pipe(z.array(z.enum(STATUSES, { message: 'Invalid status filter' })).max(STATUSES.length)),
  sortBy: z.enum(['updatedAt', 'createdAt', 'appliedDate', 'company', 'role', 'status']).default('updatedAt'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
});
