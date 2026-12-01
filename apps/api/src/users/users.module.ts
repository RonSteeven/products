import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from './user.entity.js';
import { UsersSeedService } from './users-seed.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([User])],
  providers: [UsersSeedService],
  exports: [TypeOrmModule, UsersSeedService],
})
export class UsersModule {}
