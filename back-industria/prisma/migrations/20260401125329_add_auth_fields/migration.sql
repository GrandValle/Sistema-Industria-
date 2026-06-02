/*
  Warnings:

  - A unique constraint covering the columns `[email]` on the table `tb_usuario` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE `tb_usuario` ADD COLUMN `email` VARCHAR(150) NULL,
    ADD COLUMN `role` ENUM('ADMIN', 'OPERADOR') NOT NULL DEFAULT 'OPERADOR',
    ADD COLUMN `senha` VARCHAR(255) NULL;

-- CreateIndex
CREATE UNIQUE INDEX `tb_usuario_email_key` ON `tb_usuario`(`email`);
