export type SupportChannel = {
  id: string;
  label: string;
  href: string;
  detail: string;
  /** Only channels marked verified may be shown as contact paths */
  verified: boolean;
};

export type FaqItem = {
  id: string;
  question: string;
  answer: string;
  tags: string[];
  category: string;
};

export type HelpCategory = {
  id: string;
  title: string;
  description: string;
  href: string;
};

export type Campaign = {
  id: string;
  slug: string;
  title: string;
  summary: string;
  discountLabel: string;
  startsAt: string;
  endsAt: string;
  status: "active" | "scheduled" | "expired";
  productIds: string[];
  terms?: string;
};

export type JournalArticle = {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  body: string[];
  publishedAt: string;
  category: "journal" | "buying-guide";
  coverImage: string;
  coverAlt: string;
  relatedProductIds?: string[];
  seoDescription: string;
};

export type PolicyDocument = {
  slug: string;
  title: string;
  version: string;
  publishedAt: string;
  summary: string;
  sections: { id: string; heading: string; paragraphs: string[] }[];
};

export type RfqSubmissionPayload = {
  companyName: string;
  contactName: string;
  email: string;
  phone: string;
  productNotes: string;
  quantity: number;
  fileName?: string;
  fileSize?: number;
};

export type RfqSubmissionResult =
  | { ok: true; source: "fixture" | "api"; reference: string; message: string }
  | { ok: false; source: "fixture" | "api"; message: string; fieldErrors?: Record<string, string> };

export type SupportTicketPayload = {
  name: string;
  email: string;
  orderRef?: string;
  subject: string;
  message: string;
  escalateFromAi?: boolean;
};

export type SupportTicketResult =
  | { ok: true; source: "fixture" | "api"; ticketId: string; message: string }
  | { ok: false; source: "fixture" | "api"; message: string; fieldErrors?: Record<string, string> };
