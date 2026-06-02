import { Request, Response } from "express";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

export class ReportController {
  async create(req: Request, res: Response) {
    try {
      const { modulo, destino, arquivoBase64, usuarioId, extensao } = req.body;

      if (!modulo || !destino || !arquivoBase64 || !usuarioId) {
        return res.status(400).json({
          message: "Faltam dados obrigatórios para salvar o relatório.",
        });
      }

      const base64Limpo = arquivoBase64.includes(",")
        ? arquivoBase64.split(",")[1]
        : arquivoBase64;

      const bufferArquivo = Buffer.from(base64Limpo, "base64");

      const novoRelatorio = await prisma.reportHistory.create({
        data: {
          modulo,
          destino,
          arquivoBase64: bufferArquivo, 
          usuarioId: Number(usuarioId),
          extensao: extensao || "pdf",
        },
      });

      return res.status(201).json({
        message: "Relatório salvo com sucesso!",
        id: novoRelatorio.id,
      });
    } catch (error) {
      console.error("Erro ao salvar relatório:", error);
      return res.status(500).json({ message: "Erro interno do servidor." });
    }
  }

  async list(req: Request, res: Response) {
    try {
      const { modulo } = req.query;

      if (!modulo) {
        return res.status(400).json({
          message: "É obrigatório informar o ?modulo= para buscar o histórico.",
        });
      }

      const relatorios = await prisma.reportHistory.findMany({
        where: {
          modulo: String(modulo),
        },
        select: {
          id: true,
          modulo: true,
          destino: true,
          usuarioId: true,
          criadoEm: true,
          extensao: true,
          usuario: {
            select: {
              nmUsuario: true,
            },
          },
        },
        orderBy: {
          criadoEm: "desc",
        },
      });

      return res.status(200).json(relatorios);
    } catch (error) {
      console.error("Erro ao buscar histórico:", error);
      return res.status(500).json({ message: "Erro interno do servidor." });
    }
  }

  async getById(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const relatorio = await prisma.reportHistory.findUnique({
        where: { id: Number(id) },
      });

      if (!relatorio) return res.status(404).json({ message: "Não encontrado" });

      
      const base64String = Buffer.from(relatorio.arquivoBase64).toString("base64");
      
      
      const mimeType = relatorio.extensao === "xlsx" 
        ? "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" 
        : "application/pdf";

      return res.status(200).json({
        ...relatorio,
        arquivoBase64: `data:${mimeType};base64,${base64String}`
      });
    } catch (error) {
      console.error("Erro ao buscar relatório:", error);
      return res.status(500).json({ message: "Erro ao processar arquivo" });
    }
  }
}
