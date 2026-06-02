import "dotenv/config"; 
import express from "express";
import cors from "cors";
import { packagingRoutes } from "./routes/packagingRoutes.js";
import { sweetsRoutes } from "./routes/sweetsRoutes.js";
import { wineRoutes } from "./routes/wineRoutes.js";
import { extractionRoutes } from "./routes/extractionRoutes.js";
import { bottleControlRoutes } from "./routes/bottleControlRoutes.js";
import { envaseControleRoutes } from "./routes/envaseControleRoutes.js";
import { etaRoutineRoutes } from "./routes/etaRoutineRoutes.js";
import { waterQualityRoutes } from "./routes/waterQualityRoutes.js";
import { cleaningLogRoutes } from "./routes/cleaningLogRoutes.js";
import { labExtractionRoutes } from "./routes/labExtractionRoutes.js";
import { labWineRoutes } from "./routes/labWineRoutes.js";
import { labFrutasRoutes } from "./routes/labFrutasRoutes.js";
import { labBottlingRoutes } from "./routes/labBottlingRoutes.js";
import { pestControlRoutes } from "./routes/pestControlRoutes.js";
import { sensoryAnalysisRoutes } from "./routes/sensoryAnalysisRoutes.js";
import { raisinMonitoramentoRoutes } from "./routes/raisinMonitoramentoRoutes.js";
import { authRoutes } from "./routes/Auth/authRoutes.js";
import { errorHandler } from "./middlewares/errorHandler.js";
import { tamborRouter } from "./routes/TamborEstoqueRoutes.js";
import { reports } from "./routes/ReportControllerRouter.js";
import { corporeRmEstoque } from "./routes/coporeRouter.js";
import { authMiddleware } from "./services/Auth/authMiddleware.js";

const app = express();
app.use(cors());
app.use(express.json({ limit: '1gb' }));
app.use(express.urlencoded({ limit: '1gb', extended: true }));  

// Liga a rota
app.use("/api",authRoutes);

app.use("/api", authMiddleware, [
  packagingRoutes,
  sweetsRoutes,
  wineRoutes,
  extractionRoutes,
  bottleControlRoutes,
  envaseControleRoutes,
  etaRoutineRoutes,
  waterQualityRoutes,
  cleaningLogRoutes,
  labExtractionRoutes,
  labWineRoutes,
  labFrutasRoutes,
  labBottlingRoutes,
  pestControlRoutes,
  sensoryAnalysisRoutes,
  raisinMonitoramentoRoutes,
  reports,
  corporeRmEstoque,
  tamborRouter
]);

app.use(errorHandler);

app.listen(3333, () => console.log("🚀 Backend rodando na porta 3333"));
