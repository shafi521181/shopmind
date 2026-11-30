export type CmsLocale = "en" | "bn";

export type CmsVisibility = {
  desktop?: boolean;
  mobile?: boolean;
};

export type CmsSection = {
  id?: number;
  key: string;
  type: string;
  schema_version?: number;
  layout_variant?: string | null;
  content?: Record<string, unknown> | null;
  layout?: Record<string, unknown> | null;
  style?: Record<string, unknown> | null;
  data_source?: { type?: string; [key: string]: unknown } | null;
  visibility?: CmsVisibility | null;
  is_enabled?: boolean;
  sort_order?: number;
  locale?: string;
  is_homepage?: boolean;
  global_section_id?: number | null;
};

export type CmsPage = {
  id: number;
  title: string;
  slug: string;
  locale: string;
  status: string;
  workflow_status?: string;
  template?: string | null;
  seo_title?: string | null;
  seo_description?: string | null;
  seo_keywords?: string | null;
  canonical_url?: string | null;
  noindex?: boolean;
  meta?: Record<string, unknown> | null;
  sections?: CmsSection[];
  published_at?: string | null;
};

export type CmsSeo = {
  title?: string | null;
  description?: string | null;
  canonical?: string | null;
  canonical_url?: string | null;
  og_image_path?: string | null;
  og_image_url?: string | null;
  keywords?: string | null;
  noindex?: boolean;
  robots?: string | null;
  open_graph?: Record<string, unknown> | null;
};

export type CmsGlobalSection = {
  id: number;
  key: string;
  type: string;
  locale?: string;
  layout_variant?: string | null;
  content?: Record<string, unknown> | null;
  layout?: Record<string, unknown> | null;
  style?: Record<string, unknown> | null;
  data_source?: { type?: string; [key: string]: unknown } | null;
  visibility?: CmsVisibility | null;
  published_at?: string | null;
};

export type CmsPagePayload = {
  page: CmsPage;
  seo?: CmsSeo | null;
  sections?: CmsSection[];
};

export type CmsPreviewPayload = {
  is_preview: true;
  noindex: true;
  locale: string;
  device: string;
  expires_at?: string;
  page: CmsPage | Record<string, unknown>;
  sections: CmsSection[] | Record<string, unknown>[];
  seo?: CmsSeo | null;
};

export type CmsArticle = {
  id: number;
  title: string;
  slug: string;
  locale?: string;
  type?: string;
  status: string;
  excerpt?: string | null;
  body?: string | null;
  hero_image_path?: string | null;
  seo_title?: string | null;
  seo_description?: string | null;
  published_at?: string | null;
};

export type CmsDevice = "desktop" | "mobile";

export type ResolvedCmsPage = {
  source: "cms" | "fixture" | "preview";
  page: CmsPage | null;
  sections: CmsSection[];
  seo: CmsSeo | null;
  isPreview: boolean;
};
