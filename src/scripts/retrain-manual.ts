import { Logger } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "@/app.module";
import { RetrainingService } from "@/evaluation/services/retraining.service";

async function bootstrap(): Promise<void> {
  const logger = new Logger("RetrainManualScript");
  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: ["log", "warn", "error"],
  });

  try {
    const retrainingService = app.get(RetrainingService);
    const result = await retrainingService.processEligibleRetrainingBatch();

    logger.log(`Manual retraining result: ${JSON.stringify(result)}`);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    logger.error(`Manual retraining failed: ${message}`);
    process.exitCode = 1;
  } finally {
    await app.close();
  }
}

void bootstrap();
