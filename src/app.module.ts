import { Catch, Controller, Get, Module } from '@nestjs/common';
import { GraphQLError } from 'graphql';
import { APP_FILTER } from '@nestjs/core';
import { PrismaService } from './prisma/prisma.service.js';
import { WalletService } from './wallet.service.js';
import { ApolloDriver, ApolloDriverConfig } from '@nestjs/apollo';
import { GraphQLModule } from '@nestjs/graphql';
import { AppResolver } from './app.resolver.js';
import { PrismaModule } from './prisma/prisma.module.js';

@Catch(GraphQLError)
class WalletErrorFilter {
  catch(error: GraphQLError) {
    return error;
  }
}

@Controller()
class HealthController {
  constructor(private readonly db: PrismaService) {}
  @Get('health') async health() {
    await this.db.$queryRaw`SELECT 1`;
    return 'ok';
  }
}

@Module({
  imports: [
    GraphQLModule.forRoot<ApolloDriverConfig>({
      driver: ApolloDriver,
      autoSchemaFile: true,
      playground: false,
      includeStacktraceInErrorResponses: false,
      formatError: (error) =>
        error.extensions?.code === 'INTERNAL_SERVER_ERROR'
          ? {
              message: 'Internal server error',
              extensions: { code: 'INTERNAL_SERVER_ERROR' },
            }
          : error,
    }),
    PrismaModule,
  ],
  controllers: [HealthController],
  providers: [
    AppResolver,
    WalletService,
    { provide: APP_FILTER, useClass: WalletErrorFilter },
  ],
})
export class AppModule {}
