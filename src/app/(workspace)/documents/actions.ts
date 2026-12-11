"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getHrmContext } from "@/lib/hrm/context";

export type DocumentActionState = { error?: string; success?: string };

const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB
const ALLOWED_MIME_TYPES = new Set([
  "application/pdf",
  "image/png",
  "image/jpeg",
  "image/webp",
]);

const optionalDate = z.union([z.literal(""), z.iso.date()]);
const optionalUrl = z.union([z.literal(""), z.string().trim().url().max(1000)]);

const documentSchema = z.object({
  employee_id: z.string().uuid("Select an employee."),
  title: z.string().trim().min(1, "Document title is required.").max(160),
  category: z.enum([
    "offer_letter",
    "id_proof",
    "contract",
    "tax_bank",
    "certificate",
    "other",
  ]),
  file_url: optionalUrl,
  issue_date: optionalDate,
  expiry_date: optionalDate,
  verification_status: z.enum(["pending", "verified", "rejected"]),
  notes: z.string().trim().max(2000),
});

function strValue(formData: FormData, key: string) {
  const entry = formData.get(key);
  return typeof entry === "string" ? entry : "";
}

function sanitizeFileName(name: string) {
  return name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-80) || "document";
}

export async function saveEmployeeDocument(
  _previousState: DocumentActionState,
  formData: FormData,
): Promise<DocumentActionState> {
  const context = await getHrmContext();
  if (!context.ok) return { error: context.error };

  const recordId = strValue(formData, "record_id");
  if (recordId && !z.string().uuid().safeParse(recordId).success) {
    return { error: "Invalid document identifier." };
  }

  const parsed = documentSchema.safeParse({
    employee_id: strValue(formData, "employee_id"),
    title: strValue(formData, "title"),
    category: strValue(formData, "category") || "other",
    file_url: strValue(formData, "file_url"),
    issue_date: strValue(formData, "issue_date"),
    expiry_date: strValue(formData, "expiry_date"),
    verification_status: strValue(formData, "verification_status") || "pending",
    notes: strValue(formData, "notes"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check document details." };
  }

  if (
    parsed.data.issue_date &&
    parsed.data.expiry_date &&
    parsed.data.expiry_date < parsed.data.issue_date
  ) {
    return { error: "Expiry date cannot be before issue date." };
  }

  let fileUrl: string | null = parsed.data.file_url || null;
  let storagePath: string | null = null;
  let mimeType: string | null = null;
  let fileSize: number | null = null;

  const uploaded = formData.get("file");
  if (uploaded instanceof File && uploaded.size > 0) {
    if (uploaded.size > MAX_FILE_BYTES) {
      return { error: "File exceeds the 10 MB upload limit." };
    }
    if (!ALLOWED_MIME_TYPES.has(uploaded.type)) {
      return { error: "Only PDF, PNG, JPG, or WEBP files are supported." };
    }

    const objectPath = `${context.organizationId}/${parsed.data.employee_id}/${Date.now()}-${sanitizeFileName(uploaded.name)}`;
    const { error: uploadError } = await context.supabase.storage
      .from("hrm-documents")
      .upload(objectPath, uploaded, {
        contentType: uploaded.type,
        upsert: false,
      });

    if (uploadError) {
      return {
        error: `File upload failed (${uploadError.message}). Ensure the hrm-documents storage bucket migration is applied, or provide a document URL instead.`,
      };
    }

    const { data: publicData } = context.supabase.storage
      .from("hrm-documents")
      .getPublicUrl(objectPath);

    storagePath = objectPath;
    fileUrl = publicData.publicUrl;
    mimeType = uploaded.type;
    fileSize = uploaded.size;
  }

  const payload: Record<string, unknown> = {
    employee_id: parsed.data.employee_id,
    title: parsed.data.title,
    category: parsed.data.category,
    issue_date: parsed.data.issue_date || null,
    expiry_date: parsed.data.expiry_date || null,
    verification_status: parsed.data.verification_status,
    notes: parsed.data.notes || null,
  };

  if (storagePath) {
    payload.file_url = fileUrl;
    payload.storage_path = storagePath;
    payload.mime_type = mimeType;
    payload.file_size = fileSize;
  } else if (fileUrl !== null || !recordId) {
    payload.file_url = fileUrl;
  }

  const result = recordId
    ? await context.supabase
        .from("employee_documents")
        .update(payload)
        .eq("organization_id", context.organizationId)
        .eq("id", recordId)
    : await context.supabase.from("employee_documents").insert({
        ...payload,
        organization_id: context.organizationId,
      });

  if (result.error) {
    return { error: result.error.message };
  }

  revalidatePath("/documents");
  return {
    success: recordId ? "Document record updated." : "Document added to vault.",
  };
}

export async function verifyEmployeeDocument(
  _previousState: DocumentActionState,
  formData: FormData,
): Promise<DocumentActionState> {
  const context = await getHrmContext();
  if (!context.ok) return { error: context.error };

  const recordId = strValue(formData, "record_id");
  const status = strValue(formData, "verification_status");
  if (!z.string().uuid().safeParse(recordId).success) {
    return { error: "Invalid document identifier." };
  }
  if (!["pending", "verified", "rejected"].includes(status)) {
    return { error: "Invalid verification status." };
  }

  const { error } = await context.supabase
    .from("employee_documents")
    .update({ verification_status: status })
    .eq("organization_id", context.organizationId)
    .eq("id", recordId);

  if (error) return { error: error.message };

  revalidatePath("/documents");
  return { success: `Document marked as ${status}.` };
}

export async function deleteEmployeeDocument(
  _previousState: DocumentActionState,
  formData: FormData,
): Promise<DocumentActionState> {
  const context = await getHrmContext();
  if (!context.ok) return { error: context.error };

  const recordId = strValue(formData, "record_id");
  if (!z.string().uuid().safeParse(recordId).success) {
    return { error: "Invalid document identifier." };
  }

  const storagePath = strValue(formData, "storage_path");
  if (storagePath) {
    await context.supabase.storage.from("hrm-documents").remove([storagePath]);
  }

  const { error } = await context.supabase
    .from("employee_documents")
    .delete()
    .eq("organization_id", context.organizationId)
    .eq("id", recordId);

  if (error) return { error: error.message };

  revalidatePath("/documents");
  return { success: "Document deleted." };
}
