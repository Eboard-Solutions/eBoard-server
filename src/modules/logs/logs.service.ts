import { Injectable, Logger } from '@nestjs/common';
import { promises as fsPromises } from 'fs';
import * as path from 'path';

@Injectable()
export class LogsService {
  private readonly logger = new Logger(LogsService.name);
  private async appendLog(entry: Record<string, unknown>) {
    const logsPath = path.resolve(process.cwd(), 'logs');
    await fsPromises.mkdir(logsPath, { recursive: true });

    const dateStamp = new Date().toISOString().slice(0, 10);
    const fileName = `application-${dateStamp}.log`;
    const serialized = `${JSON.stringify(entry)}\n`;

    await fsPromises.appendFile(path.join(logsPath, fileName), serialized);
  }

  async logToFile(
    message: string,
    options?: {
      ip?: string;
      context?: string;
      metadata?: Record<string, unknown>;
    },
  ) {
    const entry = {
      timestamp: new Date().toISOString(),
      ip: options?.ip ?? 'unknown',
      context: options?.context ?? 'application',
      message,
      metadata: options?.metadata ?? {},
    };

    try {
      this.logger.log(`[${options?.context ?? 'application'}] ${message}`);
      await this.appendLog(entry);
    } catch (e) {
      if (e instanceof Error) this.logger.error(e.message);
    }
  }

  async logRequest(method: string, url: string, ip: string, body?: unknown) {
    await this.logToFile(`${method} ${url} - ${ip}`, {
      ip,
      context: 'http',
      metadata: { url, body },
    });
  }

  async logJob(
    queue: string,
    jobId: string,
    status: 'queued' | 'processing' | 'completed' | 'failed',
    payload?: any,
  ) {
    await this.logToFile(`Job ${status}`, {
      context: `queue:${queue}`,
      metadata: { jobId, payload },
    });
  }
}
