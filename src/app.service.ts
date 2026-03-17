import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Cron } from '@nestjs/schedule';

@Injectable()
export class AppService {
  private readonly logger = new Logger(AppService.name);

  constructor(private readonly configService: ConfigService) {}

  getHello(): string {
    return 'Hello World!';
  }

  @Cron('*/10 * * * *') // Every 10 minutes
  async handleCron() {
    // Keep-alive is enabled by default; set KEEP_ALIVE_ENABLED=false to disable it.
    if (this.configService.get<string>('KEEP_ALIVE_ENABLED') === 'false') {
      return;
    }

    const serverUrl = (
      this.configService.get<string>('SERVER_URL') ||
      'https://roadwatch-api.onrender.com'
    ).replace(/\/+$/, '');
    const pingUrl = `${serverUrl}/ping`;

    this.logger.debug(`Pinging server to keep it alive: ${pingUrl}`);
    try {
      const response = await fetch(pingUrl, {
        signal: AbortSignal.timeout(15000),
      });
      if (response.ok) {
        this.logger.debug('Ping successful');
      } else {
        this.logger.warn(`Ping failed with status: ${response.status}`);
      }
    } catch (error) {
      this.logger.error(
        `Ping error: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }
}
