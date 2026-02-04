import { Module } from '@nestjs/common';
import { OpenDoorController } from './open-door/open-door.controller';
import { OpenDoorService } from './open-door/open-door.service';

@Module({
  imports: [],
  controllers: [OpenDoorController],
  providers: [OpenDoorService],
})
export class AppModule {}
