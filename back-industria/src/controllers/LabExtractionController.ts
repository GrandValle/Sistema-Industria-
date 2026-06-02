import type { Request, Response } from "express";
import { LabExtractionService } from "../services/LabExtractionService.js";

export const LabExtractionController = {
  async index(req: Request, res: Response) {
    try {
      const extracoes = await LabExtractionService.getAll();
      return res.json(extracoes);
    } catch (error) {
      console.error(error);
      return res
        .status(500)
        .json({ error: "Erro ao buscar análises de extração" });
    }
  },

  async store(req: Request, res: Response) {
    try {
      const novaExtracao = await LabExtractionService.create(req.body);
      return res.status(201).json(novaExtracao);
    } catch (error) {
      console.error("Erro ao salvar Extração de Laboratório:", error);
      return res
        .status(400)
        .json({ error: "Erro ao registar análise de extração" });
    }
  },
};
