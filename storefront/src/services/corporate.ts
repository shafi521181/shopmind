import type { RfqSubmissionPayload, RfqSubmissionResult } from "@/types/content";
import { ApiError } from "@/lib/api-client";
import { liveSubmitCmsForm } from "@/services/live/forms-api";

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = [
  "application/pdf",
  "image/png",
  "image/jpeg",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
];

export function validateRfqAttachment(file: File | null): string | null {
  if (!file) return null;
  if (file.size > MAX_FILE_BYTES) return "File must be 5MB or smaller.";
  if (file.type && !ALLOWED_TYPES.includes(file.type)) {
    return "Allowed types: PDF, PNG, JPG, or XLSX.";
  }
  return null;
}

/**
 * Corporate RFQ — prefers CMS form pipeline (corporate_rfq).
 * Falls back to local validation-only acceptance when API unavailable.
 */
export async function submitCorporateRfq(
  payload: RfqSubmissionPayload,
): Promise<RfqSubmissionResult> {
  const fieldErrors: Record<string, string> = {};
  if (payload.companyName.trim().length < 2) {
    fieldErrors.companyName = "Enter company name.";
  }
  if (payload.contactName.trim().length < 2) {
    fieldErrors.contactName = "Enter contact name.";
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email)) {
    fieldErrors.email = "Enter a valid email.";
  }
  if (!/^01[3-9]\d{8}$/.test(payload.phone.replace(/\s+/g, ""))) {
    fieldErrors.phone = "Enter a valid Bangladesh mobile.";
  }
  if (payload.quantity < 1) fieldErrors.quantity = "Quantity must be at least 1.";
  if (payload.productNotes.trim().length < 5) {
    fieldErrors.productNotes = "Describe the products you need.";
  }
  if (Object.keys(fieldErrors).length) {
    return {
      ok: false,
      source: "fixture",
      message: "Fix the highlighted fields.",
      fieldErrors,
    };
  }

  try {
    const res = await liveSubmitCmsForm(
      "corporate_rfq",
      {
        company_name: payload.companyName,
        contact_name: payload.contactName,
        email: payload.email,
        phone: payload.phone,
        quantity: payload.quantity,
        product_notes: payload.productNotes,
        attachment_name: payload.fileName ?? null,
      },
      "/corporate",
    );

    return {
      ok: true,
      source: "api",
      reference: `RFQ-${res.data.id}`,
      message: "RFQ received. Our corporate team will follow up using the details you submitted.",
    };
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) {
      return {
        ok: false,
        source: "api",
        message:
          "Corporate requests are not being stored yet. The CMS form corporate_rfq is not published, so this submission was not saved.",
      };
    }
    return {
      ok: false,
      source: "api",
      message: err instanceof Error ? err.message : "Submission failed. Try again.",
    };
  }
}
