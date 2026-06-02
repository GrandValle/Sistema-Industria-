import type { Request, Response } from "express";
import { BottleControlService } from "../services/BottleControlService.js";

export const BottleControlController = {
  async index(req: Request, res: Response) {
    try {
      const controles = await BottleControlService.getAll();
      return res.json(controles);
    } catch (error) {
      console.error(error);
      return res
        .status(500)
        .json({ error: "Erro ao buscar controles de garrafas" });
    }
  },

  async store(req: Request, res: Response) {
    try {
      const novoControle = await BottleControlService.create(req.body);
      return res.status(201).json(novoControle);
    } catch (error) {
      console.error("Erro ao salvar Controle de Garrafas:", error);
      return res.status(400).json({ error: 'Erro ao registrar controle de garrafas' });
    }
  }
};
