import { Request, Response } from "express";
import { TamborEstoqueService } from "../services/TamborEstoqueService.js";

export class TamborEstoqueController {
  
  async listarDisponiveis(req: Request, res: Response) {
    const service = new TamborEstoqueService();
    const tambores = await service.listarDisponiveis();
    return res.json(tambores);
  }
  async listarBaixados(req: Request, res: Response) {
    const service = new TamborEstoqueService();
    const tambores = await service.listarBaixados();
    return res.json(tambores);
  }

  async darBaixa(req: Request, res: Response) {
    const tamborId = Number(req.params.id);
    const { usuarioId, motivoBaixa, observacaoBaixa } = req.body;

    if (!usuarioId || !motivoBaixa) {
      throw new Error("Usuário e Motivo da Baixa são obrigatórios.");
    }

    const service = new TamborEstoqueService();
    const tamborAtualizado = await service.darBaixa(tamborId, usuarioId, motivoBaixa, observacaoBaixa);
    
    return res.json(tamborAtualizado);
  }
}