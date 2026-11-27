import type { IdeaCategory, IdeaStatus } from "./types";

export interface CategoryMeta {
  id: IdeaCategory;
  label: string;
  shortLabel: string;
  clusterAnchor: { x: number; y: number };
  accent: string;
  clusterGlow: string;
  bubbleTop: string;
  bubbleBottom: string;
  fill: string;
  fillHover: string;
  stroke: string;
  strokeActive: string;
  badgeBg: string;
  badgeText: string;
  badgeBorder: string;
}

// Official BDCA bright ice-blue & royal-cobalt harmony (bidarcyberarmy.org)
export const IDEA_CATEGORIES: Record<IdeaCategory, CategoryMeta> = {
  cyber: {
    id: "cyber",
    label: "Cyber & Riset",
    shortLabel: "Cyber",
    clusterAnchor: { x: -245, y: -135 },
    accent: "#1889F4",
    clusterGlow: "rgba(24, 137, 244, 0.085)",
    bubbleTop: "#FFFFFF",
    bubbleBottom: "#E3F0FE",
    fill: "rgba(24, 137, 244, 0.08)",
    fillHover: "rgba(24, 137, 244, 0.14)",
    stroke: "rgba(24, 137, 244, 0.34)",
    strokeActive: "#1151D8",
    badgeBg: "#E8F3FE",
    badgeText: "#104CB5",
    badgeBorder: "rgba(24, 137, 244, 0.30)",
  },
  dev: {
    id: "dev",
    label: "Software Dev",
    shortLabel: "Dev",
    clusterAnchor: { x: 245, y: -125 },
    accent: "#0D9488",
    clusterGlow: "rgba(13, 148, 136, 0.08)",
    bubbleTop: "#FFFFFF",
    bubbleBottom: "#DFF6F5",
    fill: "rgba(13, 148, 136, 0.07)",
    fillHover: "rgba(13, 148, 136, 0.13)",
    stroke: "rgba(13, 148, 136, 0.32)",
    strokeActive: "#0F766E",
    badgeBg: "#E6F7F6",
    badgeText: "#0F6B64",
    badgeBorder: "rgba(13, 148, 136, 0.28)",
  },
  event: {
    id: "event",
    label: "Event & Proker",
    shortLabel: "Event",
    clusterAnchor: { x: -235, y: 145 },
    accent: "#4F46E5",
    clusterGlow: "rgba(79, 70, 229, 0.075)",
    bubbleTop: "#FFFFFF",
    bubbleBottom: "#EAEBFF",
    fill: "rgba(79, 70, 229, 0.07)",
    fillHover: "rgba(79, 70, 229, 0.13)",
    stroke: "rgba(79, 70, 229, 0.30)",
    strokeActive: "#4338CA",
    badgeBg: "#EEF0FF",
    badgeText: "#3730A3",
    badgeBorder: "rgba(79, 70, 229, 0.26)",
  },
  internal: {
    id: "internal",
    label: "Internal & Branding",
    shortLabel: "Internal",
    clusterAnchor: { x: 240, y: 140 },
    accent: "#214880",
    clusterGlow: "rgba(33, 72, 128, 0.08)",
    bubbleTop: "#FFFFFF",
    bubbleBottom: "#E5EEF9",
    fill: "rgba(33, 72, 128, 0.07)",
    fillHover: "rgba(33, 72, 128, 0.13)",
    stroke: "rgba(33, 72, 128, 0.30)",
    strokeActive: "#113060",
    badgeBg: "#EBF1FA",
    badgeText: "#1B3661",
    badgeBorder: "rgba(33, 72, 128, 0.26)",
  },
};

export const CATEGORY_LIST: CategoryMeta[] = [
  IDEA_CATEGORIES.cyber,
  IDEA_CATEGORIES.dev,
  IDEA_CATEGORIES.event,
  IDEA_CATEGORIES.internal,
];

export interface StatusMeta {
  id: IdeaStatus;
  label: string;
  dotColor: string;
  bg: string;
  text: string;
  border: string;
}

export const IDEA_STATUSES: Record<IdeaStatus, StatusMeta> = {
  open: {
    id: "open",
    label: "Open",
    dotColor: "#5690D4",
    bg: "#EDF4FE",
    text: "#214880",
    border: "rgba(86, 144, 212, 0.32)",
  },
  reviewed: {
    id: "reviewed",
    label: "Under Review",
    dotColor: "#D97706",
    bg: "#FEF5E7",
    text: "#9A5207",
    border: "rgba(217, 119, 6, 0.28)",
  },
  approved: {
    id: "approved",
    label: "Approved",
    dotColor: "#0D9488",
    bg: "#E6F7F5",
    text: "#0F6B64",
    border: "rgba(13, 148, 136, 0.28)",
  },
  archived: {
    id: "archived",
    label: "Archived",
    dotColor: "#8DA6C1",
    bg: "#F1F5F9",
    text: "#475569",
    border: "rgba(141, 166, 193, 0.32)",
  },
};

export const STATUS_LIST: StatusMeta[] = [
  IDEA_STATUSES.open,
  IDEA_STATUSES.reviewed,
  IDEA_STATUSES.approved,
  IDEA_STATUSES.archived,
];

export const CATEGORY_VALUES = ["cyber", "dev", "event", "internal"] as const;
export const STATUS_VALUES = ["open", "reviewed", "approved", "archived"] as const;
