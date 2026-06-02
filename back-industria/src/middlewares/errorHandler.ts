import { Request, Response, NextFunction } from "express";
import { Prisma } from "@prisma/client";

import multer from "multer";

interface CustomError extends Error {
  statusCode?: number;
  code?: string;
  meta?: any;
  errors?: any;
  type?: string;
}

export const errorHandler = (
  err: CustomError,
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const isProduction = process.env.NODE_ENV === "production";

  console.error(
    "🚨 ================= [ERRO GLOBAL CAPTURADO] =================",
  );
  console.error("📍 Rota:", req.method, req.originalUrl);
  console.error("🕒 Data:", new Date().toISOString());
  console.error("📦 Body:", req.body);
  console.error("📌 Params:", req.params);
  console.error("🔎 Query:", req.query);
  console.error("💥 Nome:", err.name);
  console.error("💥 Mensagem:", err.message);
  console.error("💥 Código:", err.code || "SEM_CODE");
  console.error("💥 Stack:", err.stack);
  console.error(
    "==============================================================",
  );

  const sendError = (statusCode: number, message: string, details?: any) => {
    return res.status(statusCode).json({
      success: false,
      error: {
        message,
        ...(details && !isProduction ? { details } : {}),
        ...(err.code ? { code: err.code } : {}),
      },
      ...(!isProduction ? { stack: err.stack } : {}),
    });
  };

  if (err.statusCode) {
    return sendError(
      err.statusCode,
      err.message || "Erro de aplicação.",
      err.meta || err.errors,
    );
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    switch (err.code) {
      case "P2000":
        return sendError(
          400,
          "O valor informado é muito grande para o campo no banco de dados.",
          err.meta,
        );

      case "P2001":
        return sendError(
          404,
          "O registro pesquisado não foi encontrado.",
          err.meta,
        );

      case "P2002":
        return sendError(
          409,
          "Já existe um registro com essa informação única no sistema.",
          err.meta,
        );

      case "P2003":
        return sendError(
          400,
          "Falha de relacionamento. Verifique se os IDs relacionados existem.",
          err.meta,
        );

      case "P2004":
        return sendError(
          400,
          "A operação falhou devido a uma restrição no banco de dados.",
          err.meta,
        );

      case "P2005":
        return sendError(
          400,
          "O valor armazenado no banco é inválido para este campo.",
          err.meta,
        );

      case "P2006":
        return sendError(
          400,
          "O valor informado para um campo é inválido.",
          err.meta,
        );

      case "P2007":
        return sendError(
          400,
          "Erro na validação dos dados enviados.",
          err.meta,
        );

      case "P2008":
        return sendError(
          500,
          "Erro ao interpretar a consulta no banco de dados.",
          err.meta,
        );

      case "P2009":
        return sendError(
          500,
          "Falha ao validar a consulta no banco de dados.",
          err.meta,
        );

      case "P2010":
        return sendError(
          500,
          "Erro na execução da consulta no banco de dados.",
          err.meta,
        );

      case "P2011":
        return sendError(
          400,
          "Um campo obrigatório não pode ser nulo.",
          err.meta,
        );

      case "P2012":
        return sendError(
          400,
          "Está faltando um valor obrigatório para a operação.",
          err.meta,
        );

      case "P2014":
        return sendError(
          400,
          "Não foi possível alterar ou excluir este registro devido a relacionamentos existentes.",
          err.meta,
        );

      case "P2015":
        return sendError(
          404,
          "Um relacionamento necessário não foi encontrado.",
          err.meta,
        );

      case "P2016":
        return sendError(400, "Erro de interpretação na consulta.", err.meta);

      case "P2017":
        return sendError(
          400,
          "Os registros relacionados entre os modelos não estão conectados.",
          err.meta,
        );

      case "P2018":
        return sendError(
          404,
          "Um registro relacionado obrigatório não foi encontrado.",
          err.meta,
        );

      case "P2019":
        return sendError(
          400,
          "Erro de entrada nos dados enviados para a consulta.",
          err.meta,
        );

      case "P2020":
        return sendError(
          400,
          "Valor fora do intervalo permitido para o tipo de dado.",
          err.meta,
        );

      case "P2021":
        return sendError(
          500,
          "A tabela consultada não existe no banco de dados.",
          err.meta,
        );

      case "P2022":
        return sendError(
          500,
          "A coluna consultada não existe no banco de dados.",
          err.meta,
        );

      case "P2023":
        return sendError(
          400,
          "Os dados enviados estão em formato inválido.",
          err.meta,
        );

      case "P2024":
        return sendError(
          503,
          "Tempo limite ao tentar conexão com o banco de dados.",
          err.meta,
        );

      case "P2025":
        return sendError(
          404,
          "O registro que você tentou acessar não foi encontrado.",
          err.meta,
        );

      default:
        return sendError(500, "Erro conhecido do Prisma.", err.meta);
    }
  }

  if (err instanceof Prisma.PrismaClientValidationError) {
    return sendError(
      400,
      "Erro de validação nos dados enviados para o Prisma.",
      err.message,
    );
  }

  if (err instanceof Prisma.PrismaClientInitializationError) {
    return sendError(
      500,
      "Erro ao inicializar conexão com o banco de dados.",
      err.message,
    );
  }

  if (err instanceof Prisma.PrismaClientRustPanicError) {
    return sendError(
      500,
      "Falha crítica no mecanismo interno do Prisma.",
      err.message,
    );
  }

  if (err instanceof Prisma.PrismaClientUnknownRequestError) {
    return sendError(
      500,
      "Erro desconhecido ao processar a consulta no banco de dados.",
      err.message,
    );
  }




  if (err instanceof multer.MulterError) {
    switch (err.code) {
      case "LIMIT_FILE_SIZE":
        return sendError(400, "O arquivo enviado excede o tamanho permitido.");
      case "LIMIT_FILE_COUNT":
        return sendError(
          400,
          "Quantidade de arquivos excede o limite permitido.",
        );
      case "LIMIT_UNEXPECTED_FILE":
        return sendError(400, "Arquivo inesperado enviado.");
      case "LIMIT_PART_COUNT":
        return sendError(400, "Muitas partes no formulário enviado.");
      case "LIMIT_FIELD_KEY":
        return sendError(400, "Nome de campo muito grande.");
      case "LIMIT_FIELD_VALUE":
        return sendError(400, "Valor de campo muito grande.");
      case "LIMIT_FIELD_COUNT":
        return sendError(400, "Quantidade de campos excede o permitido.");
      default:
        return sendError(400, "Erro ao processar upload de arquivo.");
    }
  }

  if (err instanceof SyntaxError && "body" in err) {
    return sendError(400, "JSON inválido no corpo da requisição.");
  }

  if (err.name === "ZodError") {
    return sendError(400, "Erro de validação nos dados enviados.", err.errors);
  }

  if (err.name === "ValidationError") {
    return sendError(
      400,
      "Erro de validação nos dados enviados.",
      err.errors || err.message,
    );
  }

  if (err.message && !err.code) {
    return sendError(400, err.message);
  }

  return sendError(
    500,
    "Erro interno no servidor. Nossa equipe de manutenção já foi notificada.",
  );
};
