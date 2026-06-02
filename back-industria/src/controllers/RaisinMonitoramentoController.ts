import type { Request, Response } from "express";
import { RaisinMonitoramentoService } from "../services/RaisinMonitoramentoService.js";

export const RaisinMonitoramentoController = {
  async index(req: Request, res: Response) {
    try {
      const monitoramentos = await RaisinMonitoramentoService.getAll();
      return res.json(monitoramentos);
    } catch (error) {
      console.error(error);
      return res
        .status(500)
        .json({ error: "Erro ao buscar monitoramentos de secagem de passas" });
    }
  },

  async store(req: Request, res: Response) {
    try {
      const novoMonitoramento = await RaisinMonitoramentoService.create(
        req.body,
      );
      return res.status(201).json(novoMonitoramento);
    } catch (error) {
      console.error("Erro ao salvar Secagem de Passas:", error);
      return res
        .status(400)
        .json({ error: "Erro ao registar monitoramento de secagem" });
    }
  },
};
