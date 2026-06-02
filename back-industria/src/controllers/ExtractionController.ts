import type { Request, Response } from "express";
import { ExtractionService } from "../services/ExtractionService.js";

export const ExtractionController = {
  async index(req: Request, res: Response) {
    try {
      const extracoes = await ExtractionService.getAll();
      return res.json(extracoes);
    } catch (error) {
      console.error(error);
      return res
        .status(500)
        .json({ error: "Erro ao buscar controles de extração" });
    }
  },
  async store(req: Request, res: Response) {
    try {
      const novaExtracao = await ExtractionService.create(req.body);
      return res.status(201).json(novaExtracao);
    } catch (error) {
      console.error("Erro ao salvar Extração:", error);
      return res
        .status(400)
        .json({ error: "Erro ao registrar controle de extração" });
    }
  },
};
