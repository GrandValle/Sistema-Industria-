import type { Request, Response } from 'express';
import { WaterQualityService } from '../services/WaterQualityService.js';

export const WaterQualityController = {
  async index(req: Request, res: Response) {
    try {
      const controles = await WaterQualityService.getAll();
      return res.json(controles);
    } catch (error) {
      console.error(error);
      return res.status(500).json({ error: 'Erro ao buscar qualidade da água' });
    }
  },

  async store(req: Request, res: Response) {
    try {
      const novoControle = await WaterQualityService.create(req.body);
      return res.status(201).json(novoControle);
    } catch (error) {
      console.error("Erro ao salvar Qualidade da Água:", error);
      return res.status(400).json({ error: 'Erro ao registrar qualidade da água' });
    }
  }
};