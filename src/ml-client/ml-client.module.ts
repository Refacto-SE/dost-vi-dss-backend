import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { MLClientService } from "./ml-client.service";
import { MLHttpService, MLMockService } from "./services";

@Module({
  imports: [ConfigModule],
  providers: [MLClientService, MLHttpService, MLMockService],
  exports: [MLClientService], // Export so other modules can use it
})
export class MLClientModule {}
