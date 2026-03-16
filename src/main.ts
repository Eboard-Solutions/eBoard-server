import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ClassSerializerInterceptor, ValidationPipe } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import { GlobalExceptionFilter } from './common/filters/global-exception.filter';
import { ConfigService } from '@nestjs/config';
import { TransformInterceptor } from './common/interceptors/transform.interceptor';
import { join } from 'path';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  app.useGlobalInterceptors(
    new ClassSerializerInterceptor(app.get(Reflector)),
    new TransformInterceptor(),
  );

  app.use(helmet());

  app.enableCors({
    origin: '*',
    methods: ['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Accept', 'Authorization'],
    credentials: true,
  });

  app.useGlobalFilters(new GlobalExceptionFilter());

  app.useStaticAssets(join(__dirname, '..', 'uploads'), {
    prefix: '/uploads/',
  });

  //api versioning
  app.setGlobalPrefix('api/v1');

  //validation pipe
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true, //strip properties that do not have any decorators
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: {
        enableImplicitConversion: true, //allows implicit conversion of types
      },
      disableErrorMessages: false, //enable detailed error messages for validation failures
      enableDebugMessages: true, //enable debug messages for validation failures
    }),
  );

  const configService = app.get(ConfigService);
  const PORT: number = configService.getOrThrow<number>('PORT') || 3000;

  // swagger setup
  const nodeEnv =
    configService.get<string>('NODE_ENV') ??
    process.env.NODE_ENV ??
    'development';
  const isProduction = nodeEnv === 'production';

  if (!isProduction) {
    const config = new DocumentBuilder()
      .setTitle('eBoard API')
      .setDescription('The eBoard API description')
      .setVersion('1.0')
      .addTag('eBoard')
      .addTag('Auth', '🔐 Authentication endpoints')
      .addTag('Users', '👥 User management endpoints')
      .addBearerAuth(
        {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          name: 'Authorization',
          in: 'header',
        },
        'access-token',
      )
      .build();

    const documentFactory = () => SwaggerModule.createDocument(app, config);
    SwaggerModule.setup('api/docs', app, documentFactory(), {
      swaggerOptions: {
        persistAuthorization: true, // Keep the authorization token after page refresh
        tagsSorter: 'alpha',
        operationsSorter: 'alpha',
        docExpansion: 'none', // Collapse all endpoints by default
        filter: true, // Enable the search filter
        showRequestDuration: true, // Show request duration in the UI
        tryItOutEnabled: true, // Enable the "Try it out" feature
      },
      customCss: `
      .swagger-ui .topbar { background-color: #4a90e2; }
      .swagger-ui .topbar a { color: #fff; font-weight: bold; }
      .swagger-ui .info { border-bottom: 2px solid #4a90e2; }
      .swagger-ui .opblock.opblock-get { border-left: 5px solid #28a745; }
      .swagger-ui .opblock.opblock-post { border-left: 5px solid #007bff; }
      .swagger-ui .opblock.opblock-put { border-left: 5px solid #ffc107; }
      .swagger-ui .opblock.opblock-delete { border-left: 5px solid #dc3545; }
    `,
    });
  }

  await app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
    console.log(
      `API documentation available at http://localhost:${PORT}/api/docs`,
    );
  });
}
bootstrap();
