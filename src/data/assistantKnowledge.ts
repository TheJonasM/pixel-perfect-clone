export type AssistantIntent = "lost" | "radar" | "verification" | "support" | "general";

export const ASSISTANT_KNOWLEDGE = [
  { keywords: ["perdida", "perdido", "reportar"], intent: "lost" as const, answer: "Puedes publicar el reporte desde /report. Incluye una foto clara, ubicación exacta y datos de contacto seguros." },
  { keywords: ["radar", "mapa", "buscar"], intent: "radar" as const, answer: "El Radar permite buscar por nombre o zona, filtrar estado y especie, y usar tu ubicación actual para calcular distancias." },
  { keywords: ["verificar", "verificación", "insignia"], intent: "verification" as const, answer: "Entra a tu perfil y usa Verificar mi cuenta para activar la insignia de confianza en modo demostración." },
  { keywords: ["contacto", "soporte", "ayuda"], intent: "support" as const, answer: "Puedes escribir a soporte@pawfinds.app o usar el centro de ayuda. Estoy aquí para orientarte con la plataforma." },
];
