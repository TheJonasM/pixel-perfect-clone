export type BrandIcon = "instagram" | "facebook" | "tiktok" | "x" | "whatsapp" | "youtube";
export type BrandLink = { label: string; href: string; icon: BrandIcon };

export const SOCIAL_LINKS: BrandLink[] = [
  { label: "Instagram", href: "https://www.instagram.com/", icon: "instagram" },
  { label: "Facebook", href: "https://www.facebook.com/", icon: "facebook" },
  { label: "TikTok", href: "https://www.tiktok.com/", icon: "tiktok" },
  { label: "X", href: "https://x.com/", icon: "x" },
  { label: "WhatsApp", href: "https://wa.me/", icon: "whatsapp" },
  { label: "YouTube", href: "https://www.youtube.com/", icon: "youtube" },
];

export const SUPPORT_LINKS = {
  email: "soporte@pawfinds.app",
  help: "/support",
};
