import type { Request, Response } from "express";
import { WineService } from "../services/WineService.js";

export const WineController = {
  async index(req: Request, res: Response) {
    try {
      const vinhos = await WineService.getAll();
      return res.json(vinhos);
    } catch (error) {
      console.error(error);
      return res
        .status(500)
        .json({ error: "Erro ao buscar monitoramentos de vinhos" });
    }
  },

  async store(req: Request, res: Response) {
    try {
      const novoVinho = await WineService.create(req.body);
      return res.status(201).json(novoVinho);
    } catch (error) {
      console.error("Erro ao salvar Elaboração de Vinho:", error);
      return res
        .status(400)
        .json({ error: "Erro ao registrar elaboração de vinhos" });
    }
  },
};
