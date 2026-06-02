import { Request, Response } from "express";
import { prismaCorpore } from "../lib/prismaCorpore.js";

export class StockController {
  async getInventory(req: Request, res: Response) {
    try {
      const sql = `
        SELECT
            T.NOME                          AS LOCALESTOQUE,
            CASE 
                WHEN P.NOMEFANTASIA LIKE '%SUCO%'    THEN 'SUCOS'
                WHEN P.NOMEFANTASIA LIKE '%VINHO%'   THEN 'VINHOS'
                WHEN P.NOMEFANTASIA LIKE '%DOCE%'    THEN 'DOCES'
                WHEN P.NOMEFANTASIA LIKE '%GELEIA%'  THEN 'GELEIAS'
                WHEN P.NOMEFANTASIA LIKE '%MEL%'     THEN 'MEL'
                WHEN P.NOMEFANTASIA LIKE '%KIT%'     THEN 'KIT'
                WHEN P.NOMEFANTASIA LIKE '%UVA%'     THEN 'FRUTAS SECAS'
                WHEN P.NOMEFANTASIA LIKE '%GARRAFA%' THEN 'GARRAFAS'
            END                             AS GRUPO,
            P.NOMEFANTASIA                  AS PRODUTO,
            D.CODUNDCONTROLE                AS UNIDADE,
            L.SALDOFISICO2                  AS SALDOATUAL,
            L.SALDOFISICO2 * D.CUSTOMEDIO   AS SALDO_FINANCEIRO
        FROM TPRDLOC L (NOLOCK)
        INNER JOIN TPRODUTO P (NOLOCK) ON L.IDPRD = P.IDPRD
        INNER JOIN TLOC T (NOLOCK) ON T.CODLOC = L.CODLOC AND T.CODCOLIGADA = L.CODCOLIGADA
        LEFT JOIN TPRODUTODEF D (NOLOCK) ON D.IDPRD = P.IDPRD AND D.CODCOLIGADA = L.CODCOLIGADA
        WHERE L.CODCOLIGADA = 2
          AND L.SALDOFISICO2 <> 0          
          AND T.CODLOC IN ('1.02', '1.04')
        ORDER BY LOCALESTOQUE, GRUPO, PRODUTO
      `;

      const estoque = await prismaCorpore.$queryRawUnsafe(sql);

      return res.status(200).json(estoque);
    } catch (error) {
      console.error("Erro no CorporeRM:", error);
      return res.status(500).json({ 
        message: "Erro ao consultar estoque no ERP.",
        error: error instanceof Error ? error.message : "Desconhecido"
      });
    }
  }
}