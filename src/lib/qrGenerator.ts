import QRCode from "qrcode";
import type { PetProfile } from "@/types/pets";

export function getPetQrUrl(pawfindsId: string): string {
  if (typeof window === "undefined") {
    throw new Error("El código QR solo puede generarse en el navegador.");
  }
  return `${window.location.origin}/pet/${encodeURIComponent(pawfindsId)}`;
}

export async function generatePetQrDataUrl(pawfindsId: string): Promise<string> {
  return QRCode.toDataURL(getPetQrUrl(pawfindsId), {
    errorCorrectionLevel: "H",
    margin: 2,
    width: 512,
    color: { dark: "#0F172A", light: "#FFFFFF" },
  });
}

export async function downloadPetQrCard(pet: PetProfile): Promise<void> {
  const qrDataUrl = await generatePetQrDataUrl(pet.pawfindsId);
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  if (!context) throw new Error("No se pudo preparar la tarjeta QR para descargar.");

  const scale = 3;
  canvas.width = 1200 * scale;
  canvas.height = 1600 * scale;
  context.scale(scale, scale);
  context.fillStyle = "#F8FAFC";
  context.fillRect(0, 0, 1200, 1600);
  context.fillStyle = "#FFFFFF";
  context.beginPath();
  context.roundRect(70, 70, 1060, 1460, 48);
  context.fill();
  context.strokeStyle = "#E2E8F0";
  context.lineWidth = 2;
  context.stroke();

  const gradient = context.createLinearGradient(90, 0, 1110, 0);
  gradient.addColorStop(0, "#F43F5E");
  gradient.addColorStop(1, "#8B5CF6");
  context.fillStyle = gradient;
  context.fillRect(70, 70, 1060, 12);
  context.textAlign = "center";
  context.fillStyle = "#0F172A";
  context.font = "700 64px Arial, sans-serif";
  context.fillText(pet.name, 600, 235);
  context.fillStyle = "#64748B";
  context.font = "500 32px Arial, sans-serif";
  context.fillText("PawFinds ID", 600, 300);
  context.fillStyle = "#8B5CF6";
  context.font = "700 40px Arial, sans-serif";
  context.fillText(pet.pawfindsId, 600, 360);

  const qrImage = new Image();
  qrImage.src = qrDataUrl;
  await new Promise<void>((resolve, reject) => {
    qrImage.onload = () => resolve();
    qrImage.onerror = () => reject(new Error("No se pudo cargar el código QR para la tarjeta."));
  });
  context.drawImage(qrImage, 250, 450, 700, 700);
  context.fillStyle = "#334155";
  context.font = "500 30px Arial, sans-serif";
  context.fillText("Escanea para ver su ficha de emergencia", 600, 1240);
  context.fillStyle = "#F43F5E";
  context.font = "800 38px Arial, sans-serif";
  context.fillText("PawFinds", 600, 1400);

  const link = document.createElement("a");
  link.download = `${pet.pawfindsId.toLowerCase()}-qr.png`;
  link.href = canvas.toDataURL("image/png");
  link.click();
}
