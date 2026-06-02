import type { Request, Response } from "express";
import { EtaRoutineService } from "../services/EtaRoutineService.js";

export const EtaRoutineController = {
  async index(req: Request, res: Response) {
    try {
      const rotinas = await EtaRoutineService.getAll();
      return res.json(rotinas);
    } catch (error) {
      console.error(error);
      return res.status(500).json({ error: "Erro ao buscar rotinas da ETA" });
    }
  },

  async store(req: Request, res: Response) {
    try {
      const novaRotina = await EtaRoutineService.create(req.body);
      return res.status(201).json(novaRotina);
    } catch (error) {
      console.error("Erro ao salvar Rotina da ETA:", error);
      return res.status(400).json({ error: "Erro ao registrar rotina da ETA" });
    }
  },
};
