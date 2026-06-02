import type { Request, Response } from "express";
import { LabFrutasService } from "../services/LabFrutasService.js";

export const LabFrutasController = {
  async index(req: Request, res: Response) {
    try {
      const analises = await LabFrutasService.getAll();
      return res.json(analises);
    } catch (error) {
      console.error(error);
      return res
        .status(500)
        .json({ error: "Erro ao buscar análises de frutas" });
    }
  },

  async store(req: Request, res: Response) {
    try {
      const novaAnalise = await LabFrutasService.create(req.body);
      return res.status(201).json(novaAnalise);
    } catch (error) {
      console.error("Erro ao salvar Análise de Frutas:", error);
      return res
        .status(400)
        .json({ error: "Erro ao registar análise de laboratório (Frutas)" });
    }
  },
};
