import { z } from "zod";
import { CATEGORY_VALUES, STATUS_VALUES } from "./constants";

const HTML_TAG_REGEX = /<[^>]*>/g;
const CONTROL_CHAR_REGEX = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

export function sanitizePlainText(input: string): string {
  return input
    .replace(HTML_TAG_REGEX, "")
    .replace(CONTROL_CHAR_REGEX, "")
    .replace(/\r\n/g, "\n")
    .trim();
}

export function normalizeTag(rawTag: string): string {
  return sanitizePlainText(rawTag)
    .toLowerCase()
    .replace(/^#+/, "")
    .replace(/[^a-z0-9-_ ]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 24);
}

export const uuidSchema = z.string().uuid("ID ide tidak valid.");

export const createIdeaSchema = z.object({
  title: z
    .string()
    .transform(sanitizePlainText)
    .pipe(
      z
        .string()
        .min(4, "Judul ide minimal 4 karakter.")
        .max(60, "Judul ide maksimal 60 karakter agar terbaca rapi di dalam bubble.")
    ),
  description: z
    .string()
    .transform(sanitizePlainText)
    .pipe(
      z
        .string()
        .min(12, "Deskripsi ide minimal 12 karakter.")
        .max(2000, "Deskripsi ide maksimal 2000 karakter.")
    ),
  category: z.enum(CATEGORY_VALUES, {
    errorMap: () => ({ message: "Kategori harus dipilih dari daftar yang tersedia." }),
  }),
  tags: z
    .array(z.string())
    .default([])
    .transform((items) => {
      const unique = new Set<string>();
      for (const item of items) {
        const normalized = normalizeTag(item);
        if (normalized.length >= 2) {
          unique.add(normalized);
        }
      }
      return Array.from(unique).slice(0, 3);
    })
    .pipe(z.array(z.string().min(2).max(24)).max(3, "Maksimal 3 tag per ide.")),
  authorName: z
    .string()
    .transform(sanitizePlainText)
    .pipe(
      z
        .string()
        .min(2, "Nama pengirim minimal 2 karakter.")
        .max(100, "Nama pengirim maksimal 100 karakter.")
    ),
  authorDivision: z
    .string()
    .optional()
    .nullable()
    .transform((val) => {
      if (!val) return null;
      const clean = sanitizePlainText(val);
      return clean.length > 0 ? clean.slice(0, 50) : null;
    }),
});

export const updateIdeaSchema = z
  .object({
    status: z.enum(STATUS_VALUES).optional(),
    isPinned: z.boolean().optional(),
  })
  .refine((data) => data.status !== undefined || data.isPinned !== undefined, {
    message: "Minimal satu field (status atau isPinned) harus disertakan.",
  });

export const createCommentSchema = z.object({
  authorName: z
    .string()
    .transform(sanitizePlainText)
    .pipe(
      z
        .string()
        .min(2, "Nama minimal 2 karakter.")
        .max(100, "Nama maksimal 100 karakter.")
    ),
  content: z
    .string()
    .transform(sanitizePlainText)
    .pipe(
      z
        .string()
        .min(2, "Komentar minimal 2 karakter.")
        .max(1000, "Komentar maksimal 1000 karakter.")
    ),
});

export const listIdeasQuerySchema = z.object({
  category: z.enum([...CATEGORY_VALUES, "all"]).optional(),
  status: z.enum([...STATUS_VALUES, "all"]).optional(),
  q: z
    .string()
    .optional()
    .transform((val) => (val ? sanitizePlainText(val).slice(0, 100) : undefined)),
});

export type CreateIdeaInput = z.infer<typeof createIdeaSchema>;
export type UpdateIdeaInput = z.infer<typeof updateIdeaSchema>;
export type CreateCommentInput = z.infer<typeof createCommentSchema>;
