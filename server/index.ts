import express from "express";
import { createServer } from "http";
import path from "path";
import { fileURLToPath } from "url";
import QRCode from "qrcode";
import { generatePixPayload } from "./pix.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Configurações da chave PIX da empresa
const PIX_KEY = "61186109000150"; // CNPJ
const PIX_MERCHANT_NAME = "AGROPESO BALANCAS";
const PIX_MERCHANT_CITY = "BRASIL";

async function startServer() {
  const app = express();
  const server = createServer(app);

  app.use(express.json());

  // ── ROTA PIX: Gera payload e QR Code ──────────────────────────────────────
  app.post("/api/pix/generate", async (req, res) => {
    try {
      const { amount, txid, description } = req.body as {
        amount?: number;
        txid?: string;
        description?: string;
      };

      const payload = generatePixPayload({
        key: PIX_KEY,
        merchantName: PIX_MERCHANT_NAME,
        merchantCity: PIX_MERCHANT_CITY,
        amount: amount ? Number(amount) : undefined,
        txid: txid || "***",
        description,
      });

      // Gera o QR Code em formato base64 (Data URL PNG)
      const qrCodeDataUrl = await QRCode.toDataURL(payload, {
        errorCorrectionLevel: "M",
        margin: 2,
        width: 300,
        color: {
          dark: "#1e3a5f", // Navy
          light: "#ffffff",
        },
      });

      res.json({
        success: true,
        payload,
        qrCode: qrCodeDataUrl,
        pixKey: PIX_KEY,
        merchantName: PIX_MERCHANT_NAME,
      });
    } catch (err) {
      console.error("Erro ao gerar PIX:", err);
      res.status(500).json({ success: false, error: "Erro ao gerar PIX" });
    }
  });

  // Serve static files from dist/public in production
  const staticPath =
    process.env.NODE_ENV === "production"
      ? path.resolve(__dirname, "public")
      : path.resolve(__dirname, "..", "dist", "public");

  app.use(express.static(staticPath));

  // Handle client-side routing - serve index.html for all routes
  app.get("*", (_req, res) => {
    res.sendFile(path.join(staticPath, "index.html"));
  });

  const port = process.env.PORT || 3001;

  server.listen(port, () => {
    console.log(`Server running on http://localhost:${port}/`);
  });
}

startServer().catch(console.error);
