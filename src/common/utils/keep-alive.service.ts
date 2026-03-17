// import { Injectable, Logger } from '@nestjs/common';
// import { ConfigService } from '@nestjs/config/dist/config.service';
// import { HttpService } from '@nestjs/axios';
// import { firstValueFrom } from 'rxjs';
// import { AxiosResponse } from 'axios';
// import { Cron, CronExpression } from '@nestjs/schedule';

// @Injectable()
// export class KeepAliveService {
//   private readonly logger = new Logger(KeepAliveService.name);
//   private readonly baseUrl: string;

//   // This service is responsible for sending periodic requests to the backend to keep the server alive. This is useful in environments where the server may be put to sleep after a period of inactivity (e.g., Heroku free tier). By sending regular requests, we can prevent the server from going to sleep and ensure that it remains responsive to users.
//   constructor(
//     private readonly httpService: HttpService,
//     private readonly configService: ConfigService,
//   ) {
//     this.baseUrl =
//       this.configService.getOrThrow<string>('BACKEND_URL') ||
//       this.configService.getOrThrow<string>('APP_URL') ||
//       'http://localhost:3000';
//   }

//   onModuleInit() {
//     //start self-ping when module initializes
//     if (this.configService.getOrThrow<string>('NODE_ENV') === 'production') {
//       this.logger.log('Starting keepAlive service for production');
//       this.startSelfPing();
//     }
//   }

//   //self-ping to keep render instance alive
//   private startSelfPing() {
//     //ping every 5 minutes
//     const PING_INTERVAL = 5 * 60 * 1000; // 5 minutes in milliseconds

//     setInterval(() => {
//       void this.pingOwnerServer();
//     }, PING_INTERVAL);

//     //initial ping
//     setTimeout(() => void this.pingOwnerServer(), 5000); // ping after 5 seconds of startup
//   }

//   //ping the server to keep it alive
//   private async pingOwnerServer() {
//     try {
//       const healthUrl = `${this.baseUrl}/api/v1/health-check`;
//       const response: AxiosResponse<string> = await firstValueFrom(
//         this.httpService.get<string>(healthUrl),
//       );

//       this.logger.log(`Pinged health check endpoint: ${healthUrl}`);
//       return response;
//     } catch (error) {
//       const message =
//         error instanceof Error
//           ? error.message || 'unknown error'
//           : 'unknown error';
//       this.logger.error(`Failed to ping health check endpoint: ${message}`);
//     }
//   }
//   //log server status every hour
//   @Cron(CronExpression.EVERY_HOUR)
//   logServerStatus() {
//     this.logger.log(`Server is running. uptime: ${process.uptime()}s`);
//   }
// }
