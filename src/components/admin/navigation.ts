import {
  Bot, Briefcase, Coins, FileStack, Handshake, LayoutDashboard, LifeBuoy, Scale, ShieldAlert, ShieldCheck, Users,
  type LucideIcon,
} from "lucide-react";
import type { AdminViewId } from "@/types/admin";

export const NAV_BLOCKS: { title: string; items: { id: AdminViewId; label: string; icon: LucideIcon }[] }[] = [
  {
    title: "Operación diaria",
    items: [
      { id: "overview", label: "Centro de Mando", icon: LayoutDashboard },
      { id: "mywork", label: "Mi Trabajo", icon: Briefcase },
      { id: "cases", label: "Casos y Rescates", icon: FileStack },
      { id: "support", label: "Mesa de Apoyo", icon: LifeBuoy },
    ],
  },
  {
    title: "Ecosistema y negocio",
    items: [
      { id: "moderation", label: "Trust & Safety", icon: ShieldCheck },
      { id: "b2b", label: "Aliados B2B y Ads", icon: Handshake },
      { id: "economy", label: "Economía y Flota", icon: Coins },
      { id: "users", label: "Usuarios y Territorios", icon: Users },
    ],
  },
  {
    title: "Inteligencia, seguridad y gobierno",
    items: [
      { id: "rastro", label: "Rastro AI Studio", icon: Bot },
      { id: "secops", label: "Ciberseguridad SOC", icon: ShieldAlert },
      { id: "system", label: "Legal, Equipo y Sistema", icon: Scale },
    ],
  },
];

