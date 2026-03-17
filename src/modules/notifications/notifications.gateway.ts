import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';

@WebSocketGateway({
  cors: { origin: '*' },
  namespace: '/notification',
  path: '/ws/websockets',
})
export class NotificationsGateway
  implements OnGatewayConnection, OnGatewayDisconnect
{
  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  @WebSocketServer() server: Server;
  private logger = new Logger('NotificationsGateway');

  async handleConnection(client: Socket) {
    try {
      const token =
        (client.handshake.query.token as string) ||
        client.handshake.headers.authorization?.split(' ')[1];

      if (!token) {
        this.logger.error('No token provided');
        client.disconnect();
        return;
      }

      const payload = await this.jwtService.verifyAsync(token, {
        secret: this.configService.getOrThrow<string>('JWT_ACCESS_TOKEN'),
      });

      // Attach user to client for future use
      client['user'] = payload;
      const userId = payload.sub;

      // Join a private room named after the userId
      await client.join(userId);
      this.logger.log(`Client connected and joined room: ${userId}`);
    } catch (e) {
      this.logger.error(`Connection failed: ${e.message}`);
      client.disconnect();
    }
  }

  handleDisconnect(client: Socket) {
    this.logger.log(`Client disconnected: ${client.id}`);
  }

  sendToOne(userId: string, data: any) {
    this.server.to(userId).emit('new_notification', data);
  }

  sendToAll(data: any) {
    this.server.emit('new_notification', data);
  }
}
