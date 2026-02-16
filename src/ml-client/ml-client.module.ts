import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { MLClientService } from "@/ml-client/ml-client.service";
import { MLHttpService } from "@/ml-client/services";

@Module({
  imports: [ConfigModule],
  providers: [MLClientService, MLHttpService],
  exports: [MLClientService],
})
export class MLClientModule {}
