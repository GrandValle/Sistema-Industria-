-- CreateTable
CREATE TABLE `tb_usuario` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `nmUsuario` VARCHAR(150) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `tb_lote` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `cdLote` VARCHAR(100) NOT NULL,
    `descricao` VARCHAR(200) NULL,
    `dataProducao` DATE NULL,
    `dataValidade` DATE NULL,
    `ativo` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `tb_lote_cdLote_key`(`cdLote`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `tb_lab_vinho` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `dtReferencia` DATE NOT NULL,
    `analistaId` INTEGER NOT NULL,
    `marcaTq` VARCHAR(191) NOT NULL,
    `loteId` INTEGER NOT NULL,
    `alcoolPercent` DECIMAL(5, 2) NULL,
    `densidade` DECIMAL(8, 4) NULL,
    `acidezTotalGL` DECIMAL(6, 2) NULL,
    `acidezVolatilGL` DECIMAL(6, 2) NULL,
    `so2TotalGL` DECIMAL(6, 3) NULL,
    `so2LivreGL` DECIMAL(6, 3) NULL,
    `turbidezNTU` DECIMAL(6, 2) NULL,
    `indiceCorIC` DECIMAL(8, 3) NULL,
    `ph` DECIMAL(4, 2) NULL,
    `acucarGL` DECIMAL(6, 2) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `tb_lab_frutas_quimica` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `dtReferencia` DATE NOT NULL,
    `variedadeId` INTEGER NOT NULL,
    `areaId` INTEGER NULL,
    `linhaId` INTEGER NULL,
    `brix` DECIMAL(6, 2) NOT NULL,
    `ph` DECIMAL(4, 2) NOT NULL,
    `acidezPercent` DECIMAL(5, 2) NOT NULL,
    `ratio` DECIMAL(6, 2) NULL,
    `naoh` DECIMAL(6, 2) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `tb_area` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `cdArea` VARCHAR(50) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `tb_linha` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `cdLinha` VARCHAR(50) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `tb_lab_bottling` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `dtReferencia` DATE NOT NULL,
    `lote` VARCHAR(50) NOT NULL,
    `modeloGarrafa` VARCHAR(100) NOT NULL,
    `naoh` DECIMAL(6, 2) NULL,
    `brix` DECIMAL(6, 2) NULL,
    `acidezPercent` DECIMAL(5, 2) NULL,
    `ratio` DECIMAL(6, 2) NULL,
    `ph` DECIMAL(4, 2) NULL,
    `densidade` DECIMAL(6, 3) NULL,
    `cor520nm` DECIMAL(8, 3) NULL,
    `sensorial` VARCHAR(1000) NULL,
    `observacao` VARCHAR(1000) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `tb_lab_extraction` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `dtReferencia` DATE NOT NULL,
    `variedadeId` INTEGER NOT NULL,
    `fornecedorId` INTEGER NOT NULL,
    `naoh` DECIMAL(6, 2) NOT NULL,
    `brix` DECIMAL(6, 2) NOT NULL,
    `acidezPercent` DECIMAL(5, 2) NOT NULL,
    `ph` DECIMAL(4, 2) NOT NULL,
    `ratio` DECIMAL(6, 2) NOT NULL,
    `densidade` DECIMAL(6, 3) NOT NULL,
    `temperatura` DECIMAL(5, 2) NOT NULL,
    `aroma` VARCHAR(300) NOT NULL,
    `qtdeBag` DECIMAL(10, 2) NOT NULL,
    `volumeTotal` DECIMAL(12, 2) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `tb_variedade` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `nmVariedade` VARCHAR(150) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `tb_fornecedor` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `nmFornecedor` VARCHAR(150) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `tb_lab_extraction_cor` (
    `extractionId` INTEGER NOT NULL,
    `corId` INTEGER NOT NULL,

    PRIMARY KEY (`extractionId`, `corId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `tb_lab_extraction_seq` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `extractionId` INTEGER NOT NULL,
    `numeroInicial` INTEGER NOT NULL,
    `numeroFinal` INTEGER NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `tb_cor` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `nmCor` VARCHAR(100) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `tb_eta_routine` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `dtReferencia` DATE NOT NULL,
    `responsavel` VARCHAR(150) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `tb_eta_routine_turno` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `etaRoutineId` INTEGER NOT NULL,
    `turno` ENUM('MANHA', 'TARDE') NOT NULL,
    `hora` VARCHAR(10) NOT NULL,
    `phAguaBruta` DECIMAL(4, 2) NULL,
    `cloroAguaClorada` DECIMAL(4, 2) NULL,
    `limpezaFiltros` BOOLEAN NOT NULL DEFAULT false,
    `aberturaValvulas` BOOLEAN NOT NULL DEFAULT false,

    UNIQUE INDEX `tb_eta_routine_turno_etaRoutineId_turno_key`(`etaRoutineId`, `turno`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `tb_eta_routine_solucao` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `turnoId` INTEGER NOT NULL,
    `tipo` ENUM('BARRILHA', 'SULFATO', 'CLORO') NOT NULL,
    `aguaLitros` DECIMAL(8, 2) NULL,
    `produtoGramas` DECIMAL(8, 2) NULL,
    `fluxoPercentual` DECIMAL(5, 2) NULL,

    UNIQUE INDEX `tb_eta_routine_solucao_turnoId_tipo_key`(`turnoId`, `tipo`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `tb_water_quality` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `dtReferencia` DATE NOT NULL,
    `responsavel` VARCHAR(150) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `tb_water_quality_dtReferencia_idx`(`dtReferencia`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `tb_water_quality_turno` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `waterQualityId` INTEGER NOT NULL,
    `turno` ENUM('MANHA', 'TARDE') NOT NULL,
    `hora` TIME NULL,
    `phAguaBruta` DECIMAL(4, 2) NULL,
    `phAguaTratada` DECIMAL(4, 2) NULL,
    `cloroAguaClorada` DECIMAL(4, 2) NULL,
    `cloroAguaTratada` DECIMAL(4, 2) NULL,
    `turbidezAguaBruta` DECIMAL(5, 2) NULL,
    `turbidezAguaTratada` DECIMAL(5, 2) NULL,
    `observacoes` VARCHAR(500) NULL,

    UNIQUE INDEX `tb_water_quality_turno_waterQualityId_turno_key`(`waterQualityId`, `turno`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `tb_cleaning_log` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `area` VARCHAR(150) NOT NULL,
    `dtReferencia` DATE NOT NULL,
    `phAguaInicial` DECIMAL(4, 2) NULL,
    `horaInicioLimpeza` TIME NULL,
    `horaFimLimpeza` TIME NULL,
    `concentracaoPercentual` DECIMAL(5, 2) NULL,
    `temperaturaCelsius` DECIMAL(5, 2) NULL,
    `horaInicioEnxague` TIME NULL,
    `horaFimEnxague` TIME NULL,
    `phAguaEnxague` DECIMAL(4, 2) NULL,
    `observacao` VARCHAR(500) NULL,
    `operador` VARCHAR(150) NOT NULL,
    `responsavelAnalista` VARCHAR(150) NOT NULL,
    `responsavelGerencia` VARCHAR(150) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `tb_cleaning_log_dtReferencia_idx`(`dtReferencia`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `tb_cleaning_log_solucao` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `cleaningLogId` INTEGER NOT NULL,
    `tipo` ENUM('SODA_CAUSTICA', 'ACIDO_NITRICO', 'ACIDO_PERACETICO', 'HIPOCLORITO') NOT NULL,

    UNIQUE INDEX `tb_cleaning_log_solucao_cleaningLogId_tipo_key`(`cleaningLogId`, `tipo`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `tb_pest_control` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `dtReferencia` DATE NOT NULL,
    `responsavel` VARCHAR(150) NOT NULL,
    `observacoesGerais` VARCHAR(500) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `tb_pest_control_dtReferencia_idx`(`dtReferencia`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `tb_pest_control_registro` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `pestControlId` INTEGER NOT NULL,
    `area` VARCHAR(150) NOT NULL,
    `tipoPraga` ENUM('RATO', 'ARANHA', 'ESCORPIAO', 'BARATA', 'GRILO', 'PASSARO', 'COBRA', 'OUTROS') NOT NULL,
    `quantidade` INTEGER NOT NULL DEFAULT 0,

    UNIQUE INDEX `tb_pest_control_registro_pestControlId_area_tipoPraga_key`(`pestControlId`, `area`, `tipoPraga`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `tb_sensory_analysis` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `tipoAnalise` ENUM('SUCO', 'GELEIA_DOCE') NOT NULL,
    `dataAnalise` DATE NOT NULL,
    `lote` VARCHAR(100) NOT NULL,
    `comentarios` VARCHAR(1000) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `tb_sensory_analysis_dataAnalise_idx`(`dataAnalise`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `tb_sensory_score` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `sensoryAnalysisId` INTEGER NOT NULL,
    `criterio` ENUM('APARENCIA', 'SABOR', 'TEXTURA', 'AROMA', 'ACIDEZ', 'DOCURA', 'COR', 'AVALIACAO_GLOBAL') NOT NULL,
    `nota` INTEGER NOT NULL,

    UNIQUE INDEX `tb_sensory_score_sensoryAnalysisId_criterio_key`(`sensoryAnalysisId`, `criterio`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `tb_extraction_control` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `anoMes` VARCHAR(7) NOT NULL,
    `dataRecepcao` DATE NOT NULL,
    `produtor` VARCHAR(150) NULL,
    `area` VARCHAR(150) NULL,
    `variedade` VARCHAR(150) NULL,
    `qtdCaixas` INTEGER NULL,
    `pesoTotalKg` DOUBLE NULL,
    `horaIniExtracao` VARCHAR(5) NULL,
    `horaFimExtracao` VARCHAR(5) NULL,
    `rendimentoLiqPct` DOUBLE NULL,
    `enzimaTipo` VARCHAR(150) NULL,
    `enzimaFornecedor` VARCHAR(150) NULL,
    `enzimaTotalMl` DOUBLE NULL,
    `bagLote` VARCHAR(100) NULL,
    `bagFornecedor` VARCHAR(150) NULL,
    `bagNaoConforme` INTEGER NULL,
    `observacao` VARCHAR(1000) NULL,
    `assinaturaAnalista` VARCHAR(150) NULL,
    `assinaturaGerencia` VARCHAR(150) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `tb_extraction_control_dataRecepcao_idx`(`dataRecepcao`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `tb_extraction_temperature` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `extractionControlId` INTEGER NOT NULL,
    `etapa` ENUM('ENZIMATICO', 'PASTEURIZACAO', 'ENVASE') NOT NULL,
    `tempIni` DOUBLE NULL,
    `tempFim` DOUBLE NULL,
    `horaIni` VARCHAR(5) NULL,
    `horaFim` VARCHAR(5) NULL,

    UNIQUE INDEX `tb_extraction_temperature_extractionControlId_etapa_key`(`extractionControlId`, `etapa`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `tb_extraction_analysis` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `extractionControlId` INTEGER NOT NULL,
    `tipo` ENUM('UVA', 'SUCO') NOT NULL,
    `brix` DOUBLE NULL,
    `acidez` DOUBLE NULL,
    `relacao` DOUBLE NULL,
    `ph` DOUBLE NULL,
    `densidade` DOUBLE NULL,

    UNIQUE INDEX `tb_extraction_analysis_extractionControlId_tipo_key`(`extractionControlId`, `tipo`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `tb_extraction_drum` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `extractionControlId` INTEGER NOT NULL,
    `numero` VARCHAR(50) NOT NULL,
    `volumeL` DOUBLE NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `tb_bottle_control` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `anoMes` VARCHAR(7) NOT NULL,
    `dataControle` DATE NOT NULL,
    `loteProducao` VARCHAR(100) NOT NULL,
    `ncGd` INTEGER NOT NULL DEFAULT 0,
    `ncGc` INTEGER NOT NULL DEFAULT 0,
    `ncPerdas` INTEGER NOT NULL DEFAULT 0,
    `observacao` VARCHAR(1000) NULL,
    `assinaturaOperador` VARCHAR(150) NULL,
    `assinaturaAnalista` VARCHAR(150) NULL,
    `assinaturaGerencia` VARCHAR(150) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `tb_bottle_control_dataControle_idx`(`dataControle`),
    INDEX `tb_bottle_control_loteProducao_idx`(`loteProducao`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `tb_bottle_insumo` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `bottleControlId` INTEGER NOT NULL,
    `modeloGarrafa` VARCHAR(150) NULL,
    `fornecedor` VARCHAR(150) NULL,
    `loteGarrafa` VARCHAR(100) NULL,
    `codigoBarras` VARCHAR(50) NULL,

    INDEX `tb_bottle_insumo_codigoBarras_idx`(`codigoBarras`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `tb_envase_controle` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `usuarioId` INTEGER NOT NULL,
    `anoMes` VARCHAR(7) NOT NULL,
    `data` DATE NOT NULL,
    `loteNumero` VARCHAR(50) NULL,
    `modeloGarrafaTampa` VARCHAR(150) NULL,
    `tempEnvaseC` DECIMAL(5, 2) NULL,
    `horaInicio` VARCHAR(5) NULL,
    `horaFim` VARCHAR(5) NULL,
    `volTransferidoL` DECIMAL(10, 2) NULL,
    `totalGarrafas` INTEGER NULL,
    `rendimentoLiquidoPct` DECIMAL(5, 2) NULL,
    `tamborBagNumero` VARCHAR(50) NULL,
    `brix` DECIMAL(6, 2) NULL,
    `acidez` DECIMAL(6, 3) NULL,
    `relacao` DECIMAL(6, 2) NULL,
    `ph` DECIMAL(4, 2) NULL,
    `densidade` DECIMAL(6, 3) NULL,
    `cor520nm` DECIMAL(6, 3) NULL,
    `perdaGF` INTEGER NULL,
    `perdaGC` INTEGER NULL,
    `perdaGA` INTEGER NULL,
    `perdaGD` INTEGER NULL,
    `observacao` VARCHAR(1000) NULL,
    `assinaturaOperador` VARCHAR(150) NULL,
    `assinaturaAnalista` VARCHAR(150) NULL,
    `assinaturaGerencia` VARCHAR(150) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `tb_envase_insumo` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `controleId` INTEGER NOT NULL,
    `tipo` ENUM('GARRAFA', 'TAMPA', 'ROTULO') NOT NULL,
    `lote1` VARCHAR(50) NULL,
    `lote2` VARCHAR(50) NULL,
    `fornecedor` VARCHAR(150) NULL,
    `naoConforme` INTEGER NULL,
    `quebraEstoque` INTEGER NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `tb_envase_embalagem` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `controleId` INTEGER NOT NULL,
    `dataEmbalagem` VARCHAR(5) NULL,
    `garrafasEmbaladas` INTEGER NULL,
    `totalCaixas` INTEGER NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `tb_raisin_monitoramento` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `usuarioId` INTEGER NOT NULL,
    `lote` VARCHAR(50) NOT NULL,
    `variedade` VARCHAR(100) NULL,
    `brixFruta` DECIMAL(6, 2) NULL,
    `dataInicio` DATE NOT NULL,
    `dataFim` DATE NOT NULL,
    `tempSecagemC` DECIMAL(5, 2) NULL,
    `pesoInicialKg` DECIMAL(10, 2) NULL,
    `pesoFinalKg` DECIMAL(10, 2) NULL,
    `rendimentoPct` DECIMAL(5, 2) NULL,
    `umidadePct` DECIMAL(5, 2) NULL,
    `qtdEmbalagemUn` INTEGER NULL,
    `observacao` VARCHAR(1000) NULL,
    `assinaturaAnalista` VARCHAR(150) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `tb_wine_monitoramento` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `usuarioId` INTEGER NOT NULL,
    `assinaturaAnalista` VARCHAR(150) NULL,
    `assinaturaGerencia` VARCHAR(150) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `tb_wine_recepcao` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `monitoramentoId` INTEGER NOT NULL,
    `dataRecepcao` VARCHAR(10) NULL,
    `produtor` VARCHAR(150) NULL,
    `area` VARCHAR(100) NULL,
    `variedade` VARCHAR(100) NULL,
    `qtdCaixas` INTEGER NULL,
    `pesoUvaKg` DECIMAL(10, 2) NULL,
    `volumeL` DECIMAL(10, 2) NULL,
    `rendimentoPct` DECIMAL(5, 2) NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `tb_wine_vinificacao` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `monitoramentoId` INTEGER NOT NULL,
    `dataHora` VARCHAR(20) NULL,
    `tempC` DECIMAL(5, 2) NULL,
    `densidade` DECIMAL(6, 3) NULL,
    `aroma` VARCHAR(150) NULL,
    `remontagem` VARCHAR(150) NULL,
    `trasfega` VARCHAR(150) NULL,
    `turbidez` VARCHAR(150) NULL,
    `acucarCorrecao` VARCHAR(150) NULL,
    `leveduraClarificante` VARCHAR(150) NULL,
    `conservanteAntiox` VARCHAR(150) NULL,
    `tanqueVol` VARCHAR(100) NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `tb_wine_analise_mosto` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `monitoramentoId` INTEGER NOT NULL,
    `variedade` VARCHAR(100) NULL,
    `brix` DECIMAL(6, 2) NULL,
    `att` DECIMAL(6, 3) NULL,
    `ratio` DECIMAL(6, 2) NULL,
    `ph` DECIMAL(4, 2) NULL,
    `densidade` DECIMAL(6, 3) NULL,
    `observacao` VARCHAR(500) NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `tb_wine_analise_vinho` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `monitoramentoId` INTEGER NOT NULL,
    `densidade` DECIMAL(6, 3) NULL,
    `alcool` DECIMAL(5, 2) NULL,
    `acidez` DECIMAL(6, 3) NULL,
    `acidezVolatil` DECIMAL(6, 3) NULL,
    `so2Total` DECIMAL(6, 2) NULL,
    `so2Livre` DECIMAL(6, 2) NULL,
    `acucar` DECIMAL(6, 2) NULL,
    `cor620` DECIMAL(6, 3) NULL,
    `turbidez` DECIMAL(6, 2) NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `tb_sweets_monitoramento` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `usuarioId` INTEGER NOT NULL,
    `data` DATETIME(3) NOT NULL,
    `observacoes` VARCHAR(1000) NULL,
    `assinaturaResponsavel` VARCHAR(150) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `tb_sweets_recepcao` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `monitoramentoId` INTEGER NOT NULL,
    `turno` VARCHAR(50) NULL,
    `produtor` VARCHAR(150) NULL,
    `fruta` VARCHAR(100) NULL,
    `variedade` VARCHAR(100) NULL,
    `horaIni` VARCHAR(5) NULL,
    `horaFim` VARCHAR(5) NULL,
    `pesoTotalKg` DECIMAL(10, 2) NULL,
    `volPolpaKg` DECIMAL(10, 2) NULL,
    `volDoceKg` DECIMAL(10, 2) NULL,
    `totalPotes` INTEGER NULL,
    `totalCaixas` INTEGER NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `tb_sweets_ingrediente_bloco` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `monitoramentoId` INTEGER NOT NULL,
    `refLote` VARCHAR(100) NULL,
    `frutaId` INTEGER NULL,
    `aguaId` INTEGER NULL,
    `acucarId` INTEGER NULL,
    `pectinaId` INTEGER NULL,
    `sucoId` INTEGER NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `tb_sweets_ingrediente` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `variedadeMarca` VARCHAR(150) NULL,
    `fornecedor` VARCHAR(150) NULL,
    `pesoKg` DECIMAL(10, 2) NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `tb_sweets_analise_bloco` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `monitoramentoId` INTEGER NOT NULL,
    `refLote` VARCHAR(100) NULL,
    `analiseFrutaId` INTEGER NULL,
    `analiseDoceId` INTEGER NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `tb_sweets_analise` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `brix` DECIMAL(6, 2) NULL,
    `acidez` DECIMAL(6, 3) NULL,
    `relacao` DECIMAL(6, 2) NULL,
    `ph` DECIMAL(4, 2) NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `tb_sweets_perda_producao` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `monitoramentoId` INTEGER NOT NULL,
    `refLote` VARCHAR(100) NULL,
    `perdaPontoPreto` INTEGER NULL,
    `perdaCorpoEstranho` INTEGER NULL,
    `perdaPoteQuebrado` INTEGER NULL,
    `perdaPoteContaminado` INTEGER NULL,
    `perdaTampaAmassada` INTEGER NULL,
    `perdaFaltaLote` VARCHAR(200) NULL,
    `perdaExtras` VARCHAR(500) NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `tb_sweets_perda_embalagem` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `monitoramentoId` INTEGER NOT NULL,
    `refLote` VARCHAR(100) NULL,
    `potesId` INTEGER NULL,
    `tampasId` INTEGER NULL,
    `rotulosId` INTEGER NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `tb_sweets_embalagem` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `fornecedor` VARCHAR(150) NULL,
    `naoConforme` INTEGER NULL,
    `quebraEstoque` INTEGER NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `tb_packaging_monitoramento` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `usuarioId` INTEGER NOT NULL,
    `data` DATE NOT NULL,
    `lote` VARCHAR(100) NOT NULL,
    `assinaturaOperador` VARCHAR(150) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `tb_packaging_registro` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `monitoramentoId` INTEGER NOT NULL,
    `horario` VARCHAR(5) NULL,
    `observacao` VARCHAR(500) NULL,
    `pastPressao` DECIMAL(6, 2) NULL,
    `pastTempAgua` DECIMAL(5, 2) NULL,
    `pastTempSuco` DECIMAL(5, 2) NULL,
    `lavTemp` DECIMAL(5, 2) NULL,
    `envaseBombaHz` DECIMAL(6, 2) NULL,
    `envaseTempAtual` DECIMAL(5, 2) NULL,
    `envaseTempGarrafa` DECIMAL(5, 2) NULL,
    `tampVazao` DECIMAL(8, 2) NULL,
    `tampPerda` INTEGER NULL,
    `modeloGarrafa` VARCHAR(150) NULL,
    `jornadaInicio` VARCHAR(5) NULL,
    `jornadaFim` VARCHAR(5) NULL,
    `jornadaAlmocoInicio` VARCHAR(5) NULL,
    `jornadaAlmocoFim` VARCHAR(5) NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `_LoteToPackagingMonitoramento` (
    `A` INTEGER NOT NULL,
    `B` INTEGER NOT NULL,

    UNIQUE INDEX `_LoteToPackagingMonitoramento_AB_unique`(`A`, `B`),
    INDEX `_LoteToPackagingMonitoramento_B_index`(`B`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `_LoteToSweetsMonitoramento` (
    `A` INTEGER NOT NULL,
    `B` INTEGER NOT NULL,

    UNIQUE INDEX `_LoteToSweetsMonitoramento_AB_unique`(`A`, `B`),
    INDEX `_LoteToSweetsMonitoramento_B_index`(`B`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `_LoteToWineMonitoramento` (
    `A` INTEGER NOT NULL,
    `B` INTEGER NOT NULL,

    UNIQUE INDEX `_LoteToWineMonitoramento_AB_unique`(`A`, `B`),
    INDEX `_LoteToWineMonitoramento_B_index`(`B`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `_LoteToRaisinMonitoramento` (
    `A` INTEGER NOT NULL,
    `B` INTEGER NOT NULL,

    UNIQUE INDEX `_LoteToRaisinMonitoramento_AB_unique`(`A`, `B`),
    INDEX `_LoteToRaisinMonitoramento_B_index`(`B`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `_LabFrutasToUsuario` (
    `A` INTEGER NOT NULL,
    `B` INTEGER NOT NULL,

    UNIQUE INDEX `_LabFrutasToUsuario_AB_unique`(`A`, `B`),
    INDEX `_LabFrutasToUsuario_B_index`(`B`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `_LabFrutasToLote` (
    `A` INTEGER NOT NULL,
    `B` INTEGER NOT NULL,

    UNIQUE INDEX `_LabFrutasToLote_AB_unique`(`A`, `B`),
    INDEX `_LabFrutasToLote_B_index`(`B`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `_LabBottlingToUsuario` (
    `A` INTEGER NOT NULL,
    `B` INTEGER NOT NULL,

    UNIQUE INDEX `_LabBottlingToUsuario_AB_unique`(`A`, `B`),
    INDEX `_LabBottlingToUsuario_B_index`(`B`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `_LabBottlingToLote` (
    `A` INTEGER NOT NULL,
    `B` INTEGER NOT NULL,

    UNIQUE INDEX `_LabBottlingToLote_AB_unique`(`A`, `B`),
    INDEX `_LabBottlingToLote_B_index`(`B`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `_LabExtractionToUsuario` (
    `A` INTEGER NOT NULL,
    `B` INTEGER NOT NULL,

    UNIQUE INDEX `_LabExtractionToUsuario_AB_unique`(`A`, `B`),
    INDEX `_LabExtractionToUsuario_B_index`(`B`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `_LabExtractionToLote` (
    `A` INTEGER NOT NULL,
    `B` INTEGER NOT NULL,

    UNIQUE INDEX `_LabExtractionToLote_AB_unique`(`A`, `B`),
    INDEX `_LabExtractionToLote_B_index`(`B`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `_CorToLabFrutas` (
    `A` INTEGER NOT NULL,
    `B` INTEGER NOT NULL,

    UNIQUE INDEX `_CorToLabFrutas_AB_unique`(`A`, `B`),
    INDEX `_CorToLabFrutas_B_index`(`B`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `_EtaRoutineToUsuario` (
    `A` INTEGER NOT NULL,
    `B` INTEGER NOT NULL,

    UNIQUE INDEX `_EtaRoutineToUsuario_AB_unique`(`A`, `B`),
    INDEX `_EtaRoutineToUsuario_B_index`(`B`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `_EnvaseControleToLote` (
    `A` INTEGER NOT NULL,
    `B` INTEGER NOT NULL,

    UNIQUE INDEX `_EnvaseControleToLote_AB_unique`(`A`, `B`),
    INDEX `_EnvaseControleToLote_B_index`(`B`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `tb_lab_vinho` ADD CONSTRAINT `tb_lab_vinho_analistaId_fkey` FOREIGN KEY (`analistaId`) REFERENCES `tb_usuario`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `tb_lab_vinho` ADD CONSTRAINT `tb_lab_vinho_loteId_fkey` FOREIGN KEY (`loteId`) REFERENCES `tb_lote`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `tb_lab_frutas_quimica` ADD CONSTRAINT `tb_lab_frutas_quimica_variedadeId_fkey` FOREIGN KEY (`variedadeId`) REFERENCES `tb_variedade`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `tb_lab_frutas_quimica` ADD CONSTRAINT `tb_lab_frutas_quimica_areaId_fkey` FOREIGN KEY (`areaId`) REFERENCES `tb_area`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `tb_lab_frutas_quimica` ADD CONSTRAINT `tb_lab_frutas_quimica_linhaId_fkey` FOREIGN KEY (`linhaId`) REFERENCES `tb_linha`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `tb_lab_extraction` ADD CONSTRAINT `tb_lab_extraction_variedadeId_fkey` FOREIGN KEY (`variedadeId`) REFERENCES `tb_variedade`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `tb_lab_extraction` ADD CONSTRAINT `tb_lab_extraction_fornecedorId_fkey` FOREIGN KEY (`fornecedorId`) REFERENCES `tb_fornecedor`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `tb_lab_extraction_cor` ADD CONSTRAINT `tb_lab_extraction_cor_extractionId_fkey` FOREIGN KEY (`extractionId`) REFERENCES `tb_lab_extraction`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `tb_lab_extraction_cor` ADD CONSTRAINT `tb_lab_extraction_cor_corId_fkey` FOREIGN KEY (`corId`) REFERENCES `tb_cor`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `tb_lab_extraction_seq` ADD CONSTRAINT `tb_lab_extraction_seq_extractionId_fkey` FOREIGN KEY (`extractionId`) REFERENCES `tb_lab_extraction`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `tb_eta_routine_turno` ADD CONSTRAINT `tb_eta_routine_turno_etaRoutineId_fkey` FOREIGN KEY (`etaRoutineId`) REFERENCES `tb_eta_routine`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `tb_eta_routine_solucao` ADD CONSTRAINT `tb_eta_routine_solucao_turnoId_fkey` FOREIGN KEY (`turnoId`) REFERENCES `tb_eta_routine_turno`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `tb_water_quality_turno` ADD CONSTRAINT `tb_water_quality_turno_waterQualityId_fkey` FOREIGN KEY (`waterQualityId`) REFERENCES `tb_water_quality`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `tb_cleaning_log_solucao` ADD CONSTRAINT `tb_cleaning_log_solucao_cleaningLogId_fkey` FOREIGN KEY (`cleaningLogId`) REFERENCES `tb_cleaning_log`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `tb_pest_control_registro` ADD CONSTRAINT `tb_pest_control_registro_pestControlId_fkey` FOREIGN KEY (`pestControlId`) REFERENCES `tb_pest_control`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `tb_sensory_score` ADD CONSTRAINT `tb_sensory_score_sensoryAnalysisId_fkey` FOREIGN KEY (`sensoryAnalysisId`) REFERENCES `tb_sensory_analysis`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `tb_extraction_temperature` ADD CONSTRAINT `tb_extraction_temperature_extractionControlId_fkey` FOREIGN KEY (`extractionControlId`) REFERENCES `tb_extraction_control`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `tb_extraction_analysis` ADD CONSTRAINT `tb_extraction_analysis_extractionControlId_fkey` FOREIGN KEY (`extractionControlId`) REFERENCES `tb_extraction_control`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `tb_extraction_drum` ADD CONSTRAINT `tb_extraction_drum_extractionControlId_fkey` FOREIGN KEY (`extractionControlId`) REFERENCES `tb_extraction_control`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `tb_bottle_insumo` ADD CONSTRAINT `tb_bottle_insumo_bottleControlId_fkey` FOREIGN KEY (`bottleControlId`) REFERENCES `tb_bottle_control`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `tb_envase_controle` ADD CONSTRAINT `tb_envase_controle_usuarioId_fkey` FOREIGN KEY (`usuarioId`) REFERENCES `tb_usuario`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `tb_envase_insumo` ADD CONSTRAINT `tb_envase_insumo_controleId_fkey` FOREIGN KEY (`controleId`) REFERENCES `tb_envase_controle`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `tb_envase_embalagem` ADD CONSTRAINT `tb_envase_embalagem_controleId_fkey` FOREIGN KEY (`controleId`) REFERENCES `tb_envase_controle`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `tb_raisin_monitoramento` ADD CONSTRAINT `tb_raisin_monitoramento_usuarioId_fkey` FOREIGN KEY (`usuarioId`) REFERENCES `tb_usuario`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `tb_wine_monitoramento` ADD CONSTRAINT `tb_wine_monitoramento_usuarioId_fkey` FOREIGN KEY (`usuarioId`) REFERENCES `tb_usuario`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `tb_wine_recepcao` ADD CONSTRAINT `tb_wine_recepcao_monitoramentoId_fkey` FOREIGN KEY (`monitoramentoId`) REFERENCES `tb_wine_monitoramento`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `tb_wine_vinificacao` ADD CONSTRAINT `tb_wine_vinificacao_monitoramentoId_fkey` FOREIGN KEY (`monitoramentoId`) REFERENCES `tb_wine_monitoramento`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `tb_wine_analise_mosto` ADD CONSTRAINT `tb_wine_analise_mosto_monitoramentoId_fkey` FOREIGN KEY (`monitoramentoId`) REFERENCES `tb_wine_monitoramento`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `tb_wine_analise_vinho` ADD CONSTRAINT `tb_wine_analise_vinho_monitoramentoId_fkey` FOREIGN KEY (`monitoramentoId`) REFERENCES `tb_wine_monitoramento`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `tb_sweets_monitoramento` ADD CONSTRAINT `tb_sweets_monitoramento_usuarioId_fkey` FOREIGN KEY (`usuarioId`) REFERENCES `tb_usuario`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `tb_sweets_recepcao` ADD CONSTRAINT `tb_sweets_recepcao_monitoramentoId_fkey` FOREIGN KEY (`monitoramentoId`) REFERENCES `tb_sweets_monitoramento`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `tb_sweets_ingrediente_bloco` ADD CONSTRAINT `tb_sweets_ingrediente_bloco_monitoramentoId_fkey` FOREIGN KEY (`monitoramentoId`) REFERENCES `tb_sweets_monitoramento`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `tb_sweets_ingrediente_bloco` ADD CONSTRAINT `tb_sweets_ingrediente_bloco_frutaId_fkey` FOREIGN KEY (`frutaId`) REFERENCES `tb_sweets_ingrediente`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `tb_sweets_ingrediente_bloco` ADD CONSTRAINT `tb_sweets_ingrediente_bloco_aguaId_fkey` FOREIGN KEY (`aguaId`) REFERENCES `tb_sweets_ingrediente`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `tb_sweets_ingrediente_bloco` ADD CONSTRAINT `tb_sweets_ingrediente_bloco_acucarId_fkey` FOREIGN KEY (`acucarId`) REFERENCES `tb_sweets_ingrediente`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `tb_sweets_ingrediente_bloco` ADD CONSTRAINT `tb_sweets_ingrediente_bloco_pectinaId_fkey` FOREIGN KEY (`pectinaId`) REFERENCES `tb_sweets_ingrediente`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `tb_sweets_ingrediente_bloco` ADD CONSTRAINT `tb_sweets_ingrediente_bloco_sucoId_fkey` FOREIGN KEY (`sucoId`) REFERENCES `tb_sweets_ingrediente`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `tb_sweets_analise_bloco` ADD CONSTRAINT `tb_sweets_analise_bloco_monitoramentoId_fkey` FOREIGN KEY (`monitoramentoId`) REFERENCES `tb_sweets_monitoramento`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `tb_sweets_analise_bloco` ADD CONSTRAINT `tb_sweets_analise_bloco_analiseFrutaId_fkey` FOREIGN KEY (`analiseFrutaId`) REFERENCES `tb_sweets_analise`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `tb_sweets_analise_bloco` ADD CONSTRAINT `tb_sweets_analise_bloco_analiseDoceId_fkey` FOREIGN KEY (`analiseDoceId`) REFERENCES `tb_sweets_analise`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `tb_sweets_perda_producao` ADD CONSTRAINT `tb_sweets_perda_producao_monitoramentoId_fkey` FOREIGN KEY (`monitoramentoId`) REFERENCES `tb_sweets_monitoramento`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `tb_sweets_perda_embalagem` ADD CONSTRAINT `tb_sweets_perda_embalagem_monitoramentoId_fkey` FOREIGN KEY (`monitoramentoId`) REFERENCES `tb_sweets_monitoramento`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `tb_sweets_perda_embalagem` ADD CONSTRAINT `tb_sweets_perda_embalagem_potesId_fkey` FOREIGN KEY (`potesId`) REFERENCES `tb_sweets_embalagem`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `tb_sweets_perda_embalagem` ADD CONSTRAINT `tb_sweets_perda_embalagem_tampasId_fkey` FOREIGN KEY (`tampasId`) REFERENCES `tb_sweets_embalagem`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `tb_sweets_perda_embalagem` ADD CONSTRAINT `tb_sweets_perda_embalagem_rotulosId_fkey` FOREIGN KEY (`rotulosId`) REFERENCES `tb_sweets_embalagem`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `tb_packaging_monitoramento` ADD CONSTRAINT `tb_packaging_monitoramento_usuarioId_fkey` FOREIGN KEY (`usuarioId`) REFERENCES `tb_usuario`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `tb_packaging_registro` ADD CONSTRAINT `tb_packaging_registro_monitoramentoId_fkey` FOREIGN KEY (`monitoramentoId`) REFERENCES `tb_packaging_monitoramento`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `_LoteToPackagingMonitoramento` ADD CONSTRAINT `_LoteToPackagingMonitoramento_A_fkey` FOREIGN KEY (`A`) REFERENCES `tb_lote`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `_LoteToPackagingMonitoramento` ADD CONSTRAINT `_LoteToPackagingMonitoramento_B_fkey` FOREIGN KEY (`B`) REFERENCES `tb_packaging_monitoramento`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `_LoteToSweetsMonitoramento` ADD CONSTRAINT `_LoteToSweetsMonitoramento_A_fkey` FOREIGN KEY (`A`) REFERENCES `tb_lote`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `_LoteToSweetsMonitoramento` ADD CONSTRAINT `_LoteToSweetsMonitoramento_B_fkey` FOREIGN KEY (`B`) REFERENCES `tb_sweets_monitoramento`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `_LoteToWineMonitoramento` ADD CONSTRAINT `_LoteToWineMonitoramento_A_fkey` FOREIGN KEY (`A`) REFERENCES `tb_lote`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `_LoteToWineMonitoramento` ADD CONSTRAINT `_LoteToWineMonitoramento_B_fkey` FOREIGN KEY (`B`) REFERENCES `tb_wine_monitoramento`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `_LoteToRaisinMonitoramento` ADD CONSTRAINT `_LoteToRaisinMonitoramento_A_fkey` FOREIGN KEY (`A`) REFERENCES `tb_lote`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `_LoteToRaisinMonitoramento` ADD CONSTRAINT `_LoteToRaisinMonitoramento_B_fkey` FOREIGN KEY (`B`) REFERENCES `tb_raisin_monitoramento`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `_LabFrutasToUsuario` ADD CONSTRAINT `_LabFrutasToUsuario_A_fkey` FOREIGN KEY (`A`) REFERENCES `tb_lab_frutas_quimica`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `_LabFrutasToUsuario` ADD CONSTRAINT `_LabFrutasToUsuario_B_fkey` FOREIGN KEY (`B`) REFERENCES `tb_usuario`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `_LabFrutasToLote` ADD CONSTRAINT `_LabFrutasToLote_A_fkey` FOREIGN KEY (`A`) REFERENCES `tb_lab_frutas_quimica`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `_LabFrutasToLote` ADD CONSTRAINT `_LabFrutasToLote_B_fkey` FOREIGN KEY (`B`) REFERENCES `tb_lote`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `_LabBottlingToUsuario` ADD CONSTRAINT `_LabBottlingToUsuario_A_fkey` FOREIGN KEY (`A`) REFERENCES `tb_lab_bottling`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `_LabBottlingToUsuario` ADD CONSTRAINT `_LabBottlingToUsuario_B_fkey` FOREIGN KEY (`B`) REFERENCES `tb_usuario`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `_LabBottlingToLote` ADD CONSTRAINT `_LabBottlingToLote_A_fkey` FOREIGN KEY (`A`) REFERENCES `tb_lab_bottling`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `_LabBottlingToLote` ADD CONSTRAINT `_LabBottlingToLote_B_fkey` FOREIGN KEY (`B`) REFERENCES `tb_lote`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `_LabExtractionToUsuario` ADD CONSTRAINT `_LabExtractionToUsuario_A_fkey` FOREIGN KEY (`A`) REFERENCES `tb_lab_extraction`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `_LabExtractionToUsuario` ADD CONSTRAINT `_LabExtractionToUsuario_B_fkey` FOREIGN KEY (`B`) REFERENCES `tb_usuario`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `_LabExtractionToLote` ADD CONSTRAINT `_LabExtractionToLote_A_fkey` FOREIGN KEY (`A`) REFERENCES `tb_lab_extraction`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `_LabExtractionToLote` ADD CONSTRAINT `_LabExtractionToLote_B_fkey` FOREIGN KEY (`B`) REFERENCES `tb_lote`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `_CorToLabFrutas` ADD CONSTRAINT `_CorToLabFrutas_A_fkey` FOREIGN KEY (`A`) REFERENCES `tb_cor`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `_CorToLabFrutas` ADD CONSTRAINT `_CorToLabFrutas_B_fkey` FOREIGN KEY (`B`) REFERENCES `tb_lab_frutas_quimica`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `_EtaRoutineToUsuario` ADD CONSTRAINT `_EtaRoutineToUsuario_A_fkey` FOREIGN KEY (`A`) REFERENCES `tb_eta_routine`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `_EtaRoutineToUsuario` ADD CONSTRAINT `_EtaRoutineToUsuario_B_fkey` FOREIGN KEY (`B`) REFERENCES `tb_usuario`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `_EnvaseControleToLote` ADD CONSTRAINT `_EnvaseControleToLote_A_fkey` FOREIGN KEY (`A`) REFERENCES `tb_envase_controle`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `_EnvaseControleToLote` ADD CONSTRAINT `_EnvaseControleToLote_B_fkey` FOREIGN KEY (`B`) REFERENCES `tb_lote`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
