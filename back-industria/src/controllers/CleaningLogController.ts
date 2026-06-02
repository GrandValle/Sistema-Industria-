import type { Request, Response } from 'express';
import { CleaningLogService } from '../services/CleaningLogService.js';

export const CleaningLogController = {
  async index(req: Request, res: Response) {
    try {
      const logs = await CleaningLogService.getAll();
      return res.json(logs);
    } catch (error) {
      console.error(error);
      return res.status(500).json({ error: 'Erro ao buscar registos de limpeza' });
    }
  },

  async store(req: Request, res: Response) {
    try {
      const novoLog = await CleaningLogService.create(req.body);
      return res.status(201).json(novoLog);
    } catch (error) {
      console.error("Erro ao salvar Registo de Limpeza:", error);
      return res.status(400).json({ error: 'Erro ao registar limpeza (CIP)' });
    }
  }
};