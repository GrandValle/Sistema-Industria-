import type { Request, Response } from "express";
import { PackagingService } from "../services/PackagingService.js";

export const PackagingController = {
  async index(req: Request, res: Response) {
    try {
      const monitoramentos = await PackagingService.getAll();
      return res.json(monitoramentos);
    } catch (error) {
      console.error(error);
      return res
        .status(500)
        .json({ error: "Erro ao buscar monitoramentos de envase" });
    }
  },

  async store(req: Request, res: Response) {
    try {
        const novoMonitoramento = await PackagingService.create(req.body)
        return res.status(201).json(novoMonitoramento)
    } catch (error) {
      console.error("Erro ao salvar Envase:", error);
      return res.status(400).json({ error: 'Erro ao registrar monitoramento de envase' });
    }
  },
};
