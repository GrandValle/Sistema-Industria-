import type { Request, Response } from 'express';
import { LabWineService } from '../services/LabWineService.js';

export const LabWineController = {
  async index(req: Request, res: Response) {
    try {
      const analises = await LabWineService.getAll();
      return res.json(analises);
    } catch (error) {
      console.error(error);
      return res.status(500).json({ error: 'Erro ao buscar análises de vinho' });
    }
  },

  async store(req: Request, res: Response) {
    try {
      const novaAnalise = await LabWineService.create(req.body);
      return res.status(201).json(novaAnalise);
    } catch (error) {
      console.error("Erro ao salvar Análise de Vinho:", error);
      return res.status(400).json({ error: 'Erro ao registar análise de laboratório (Vinhos)' });
    }
  }
};