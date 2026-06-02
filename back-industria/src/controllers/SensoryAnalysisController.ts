import type { Request, Response } from "express";
import { SensoryAnalysisService } from "../services/SensoryAnalysisService.js";

export const SensoryAnalysisController = {
  async index(req: Request, res: Response) {
    try {
      const analises = await SensoryAnalysisService.getAll();
      return res.json(analises);
    } catch (error) {
      console.error(error);
      return res
        .status(500)
        .json({ error: "Erro ao buscar análises sensoriais" });
    }
  },

  async store(req: Request, res: Response) {
    try {
      const novaAnalise = await SensoryAnalysisService.create(req.body);
      return res.status(201).json(novaAnalise);
    } catch (error) {
      console.error("Erro ao salvar Análise Sensorial:", error);
      return res
        .status(400)
        .json({ error: "Erro ao registar análise sensorial" });
    }
  },
};
