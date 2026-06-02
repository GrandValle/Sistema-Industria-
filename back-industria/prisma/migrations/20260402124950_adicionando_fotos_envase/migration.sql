-- AlterTable
ALTER TABLE `tb_envase_embalagem` MODIFY `dataEmbalagem` VARCHAR(30) NULL;

-- CreateTable
CREATE TABLE `tb_envase_foto` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `controleId` INTEGER NOT NULL,
    `foto` LONGBLOB NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `tb_envase_foto` ADD CONSTRAINT `tb_envase_foto_controleId_fkey` FOREIGN KEY (`controleId`) REFERENCES `tb_envase_controle`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
