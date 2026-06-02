import type { Request, Response } from 'express';
import { PestControlService } from '../services/PestControlService.js';

export const PestControlController = {
  async index(req: Request, res: Response) {
    try {
      const relatorios = await PestControlService.getAll();
      return res.json(relatorios);
    } catch (error) {
      console.error(error);
      return res.status(500).json({ error: 'Erro ao buscar controles de pragas' });
    }
  },

  async store(req: Request, res: Response) {
    try {
      const novoRelatorio = await PestControlService.create(req.body);
      return res.status(201).json(novoRelatorio);
    } catch (error) {
      console.error("Erro ao salvar Controle de Pragas:", error);
      return res.status(400).json({ error: 'Erro ao registar controle de pragas' });
    }
  }
};