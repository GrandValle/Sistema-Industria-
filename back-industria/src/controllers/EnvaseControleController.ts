import type { Request, Response } from 'express';
import { EnvaseControleService } from '../services/EnvaseControleService.js';

export const EnvaseControleController = {
  async index(req: Request, res: Response) {
    try {
      const controles = await EnvaseControleService.getAll();
      return res.json(controles);
    } catch (error) {
      console.error(error);
      return res.status(500).json({ error: 'Erro ao buscar controles de envase' });
    }
  },

  async store(req: Request, res: Response) {
    try {
      const novoControle = await EnvaseControleService.create(req.body);
      return res.status(201).json(novoControle);
    } catch (error) {
      console.error("Erro ao salvar Controle de Envase:", error);
      return res.status(400).json({ error: 'Erro ao registrar controle de envase' });
    }
  }
};