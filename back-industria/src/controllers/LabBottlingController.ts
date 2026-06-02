import type { Request, Response } from 'express';
import { LabBottlingService } from '../services/LabBottlingService.js';

export const LabBottlingController = {
  async index(req: Request, res: Response) {
    try {
      const analises = await LabBottlingService.getAll();
      return res.json(analises);
    } catch (error) {
      console.error(error);
      return res.status(500).json({ error: 'Erro ao buscar análises de laboratório (Envase)' });
    }
  },

  async store(req: Request, res: Response) {
    try {
      const novaAnalise = await LabBottlingService.create(req.body);
      return res.status(201).json(novaAnalise);
    } catch (error) {
      console.error("Erro ao salvar Lab Envase:", error);
      return res.status(400).json({ error: 'Erro ao registar análise de laboratório (Envase)' });
    }
  }
};