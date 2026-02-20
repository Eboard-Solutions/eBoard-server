import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';

@WebSocketGateway({
  cors: { origin: '*' },
  namespace: 'notification',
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
      // const token = client.handshake.query.token as string;

      // if (!token) {
      //     client.disconnect();
      //     return;
      //   }

      const payload = {
        sub: '123',
      }; /*await this.jwtService.verifyAsync(token, {
        secret: this.configService.getOrThrow<string>('JWT_ACCESS_TOKEN'),
      });*/

      const userId = payload.sub;

      client.join(userId);
    } catch (e) {
      client.join('123');
      // client.disconnect();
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
