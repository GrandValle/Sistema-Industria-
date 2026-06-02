import type { Request, Response } from "express";
import { SweetsService } from "../services/SweetsService.js";

export const SweetsController = {
  async index(req: Request, res: Response) {
    try {
      const doces = await SweetsService.getAll();
      return res.json(doces);
    } catch (error) {
      console.error(error);
      return res
        .status(500)
        .json({ error: "Erro ao buscar monitoramentos de doces" });
    }
  },

  async store(req: Request, res: Response) {
    try {
      const novoDoce = await SweetsService.create(req.body);
      return res.status(201).json(novoDoce);
    } catch (error) {
      console.error("Erro ao salvar Elaboração de Doces:", error);
      return res
        .status(400)
        .json({ error: "Erro ao registrar elaboração de doces" });
    }
  },
};
