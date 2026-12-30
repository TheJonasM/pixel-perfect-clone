import { ASSISTANT_KNOWLEDGE, type AssistantIntent } from "@/data/assistantKnowledge";

export interface AssistantReply {
  intent: AssistantIntent;
  text: string;
}

export async function askRastro(question: string): Promise<AssistantReply> {
  const normalized = question.trim().toLocaleLowerCase("es-CO");
  const match = ASSISTANT_KNOWLEDGE.find((item) =>
    item.keywords.some((keyword) => normalized.includes(keyword)),
  );
  return {
    intent: match?.intent ?? "general",
    text: match?.answer ?? "Puedo ayudarte con reportes, el Radar, tu perfil y soporte. Cuéntame qué necesitas resolver.",
  };
}
