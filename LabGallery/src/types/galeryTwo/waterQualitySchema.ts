import { z } from "zod";

export const waterQualitySchema = z.object({
  data: z.date(),
  responsavel: z.string().min(1, "O responsável é obrigatório"),
  turno: z.enum(["Manhã", "Tarde"], {
  message: "Selecione o turno",
}),
  
  hora: z.string().min(1, "Horário obrigatório"),
  
  ph_01: z.coerce.number().optional(),
  ph_03: z.coerce.number().optional(),
  
 cloro_02: z.coerce.number()
  .min(0.2, "O valor mínimo é 0.2")
  .max(5.0, "O valor máximo é 5.0"),

  cloro_03: z.coerce.number()
  .min(0.2, "O valor mínimo é 0.2")
  .max(5.0, "O valor máximo é 5.0"),
  
  turbidez_01: z.coerce.number().optional(),
  turbidez_03: z.coerce.number().optional(),
  
  obs: z.string().optional(),
});

export type WaterQualityFormData = z.infer<typeof waterQualitySchema>;