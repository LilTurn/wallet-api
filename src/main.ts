import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const key = process.env.WALLET_API_KEY;
  if (key) {
    app.use(
      '/graphql',
      (
        req: { headers: Record<string, unknown> },
        res: { sendStatus: (status: number) => void },
        next: () => void,
      ) => {
        if (req.headers.authorization !== `Bearer ${key}`)
          return res.sendStatus(401);
        next();
      },
    );
  }
  app.enableShutdownHooks();
  await app.listen(Number(process.env.PORT ?? 3000));
}

await bootstrap();
