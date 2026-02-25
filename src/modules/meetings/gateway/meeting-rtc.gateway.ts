import { Server, Socket } from 'socket.io';
import {
  WebSocketServer,
  OnGatewayConnection,
  OnGatewayDisconnect,
  WebSocketGateway,
  SubscribeMessage,
  ConnectedSocket,
  MessageBody,
} from '@nestjs/websockets';
import { MeetingSessionService } from '../meetingSession.service';

interface ClientData {
  sessionId: string;
  userId: string;
  organisationId: string;
  peerId: string;
  socketId?: string;
}

@WebSocketGateway({
  cors: {
    origin: '*',
    credentials: true,
  },
})
export class MeetingRtcGateway
  implements OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  server: Server;

  constructor(private readonly sessionService: MeetingSessionService) {}

  handleConnection(client: Socket) {
    console.log(`Client connected: ${client.id}`);
  }

  async handleDisconnect(client: Socket<any, any, any, ClientData>) {
    console.log(`Client disconnected: ${client.id}`);

    //try to mark participant as disconnected
    try {
      const sessionId = client.data.sessionId;
      const userId = client.data.userId;
      const organisationId = client.data.organisationId;

      if (sessionId && userId && organisationId) {
        await this.sessionService.leaveSession(
          organisationId,
          sessionId,
          userId,
        );

        //notify others in the room
        client.to(sessionId).emit('participant-left', {
          userId,
          socketId: client.id,
        });
      }
    } catch (error) {
      console.error('Error handling disconnect:', error);
    }
  }

  //join a meeting room
  @SubscribeMessage('join-room')
  async handleJoinRoom(
    @ConnectedSocket() client: Socket<any, any, any, ClientData>,
    @MessageBody()
    data: {
      sessionId: string;
      userId: string;
      organisationId: string;
      peerId: string;
    },
  ) {
    try {
      //store session data in socket
      client.data.sessionId = data.sessionId;
      client.data.userId = data.userId;
      client.data.organisationId = data.organisationId;
      client.data.peerId = data.peerId;

      //join the socket.IO room
      await client.join(data.sessionId);

      //add participants to the database
      await this.sessionService.joinSession(
        data.organisationId,
        data.peerId,
        data.sessionId,
        data.userId,
        client.id,
      );

      //get all existing participants
      const participants = await this.sessionService.getParticipants(
        data.organisationId,
        data.sessionId,
      );

      //send all participants to the new user
      client.emit('room-participants', {
        participants: participants.map((p) => ({
          userId: p.userId,
          peerId: p.peerId,
          socketId: p.socketId,
          audioEnabled: p.audioEnabled,
          videoEnabled: p.videoEnabled,
          screenShareEnabled: p.screenShareEnabled,
          sessionRole: p.sessionRole,
        })),
      });

      //notify others in the room about new participant
      client.to(data.sessionId).emit('participant-joined', {
        userId: data.userId,
        peerId: data.peerId,
        socketId: client.id,
      });

      return { success: true, participantCount: participants.length };
    } catch (error) {
      const message = error instanceof Error ? error : 'unknown error';
      console.error('Error joining room:', error);
      return { success: false, error: message };
    }
  }

  //leave a meeting room
  @SubscribeMessage('leave-room')
  async handleLeaveRoom(
    @ConnectedSocket() client: Socket<any, any, any, ClientData>,
    @MessageBody() data: { sessionId: string; userId: string },
  ) {
    try {
      const { sessionId, userId, organisationId } = client.data;

      if (sessionId && userId && organisationId) {
        await this.sessionService.leaveSession(
          organisationId,
          sessionId,
          userId,
        );
        //leave the socket.IO room
        await client.leave(sessionId);
        //notify others
        client.to(data.sessionId).emit('participant-left', {
          userId: data.userId,
          socketId: client.id,
        });

        return { success: true };
      }
    } catch (error) {
      const message = error instanceof Error ? error : 'unknown error';
      console.error('Error leaving room:', error);
      return { success: false, error: message };
    }
  }

  //WebRTC signalling: offer
  @SubscribeMessage('webrtc-offer')
  handleWebRTCOffer(
    @ConnectedSocket() client: Socket<any, any, any, ClientData>,
    @MessageBody()
    data: {
      targetUserId: string;
      targetSocketId: string;
      offer: RTCSessionDescriptionInit;
    },
  ) {
    const { userId, peerId } = client.data;

    // Forward the offer to the target user
    this.server.to(data.targetSocketId).emit('webrtc-offer', {
      fromUserId: userId,
      fromPeerId: peerId,
      fromSocketId: client.id,
      offer: data.offer,
    });

    return { success: true };
  }
  //WebRTC signalling: answer
  @SubscribeMessage('webrtc-answer')
  handleWebRTCAnswer(
    @ConnectedSocket() client: Socket<any, any, any, ClientData>,
    @MessageBody()
    data: {
      targetSocketId: string;
      answer: RTCSessionDescriptionInit;
    },
  ) {
    const { userId, peerId } = client.data;

    // Forward the answer to the target user
    this.server.to(data.targetSocketId).emit('webrtc-answer', {
      fromUserId: userId,
      fromPeerId: peerId,
      fromSocketId: client.id,
      answer: data.answer,
    });

    return { success: true };
  }
  //WebRTC signalling: ICE candidate
  @SubscribeMessage('ice-candidate')
  handleICECandidate(
    @ConnectedSocket() client: Socket<any, any, any, ClientData>,
    @MessageBody()
    data: {
      targetSocketId: string;
      candidate: RTCIceCandidateInit;
    },
  ) {
    //forward ICE candidate to the target user
    this.server.to(data.targetSocketId).emit('ice-candidate', {
      fromSocketId: client.id,
      candidate: data.candidate,
    });

    return { success: true };
  }

  //Toggle audio
  @SubscribeMessage('toggle-audio')
  async handleToggleAudio(
    @ConnectedSocket() client: Socket<any, any, any, ClientData>,
    @MessageBody() data: { audioEnable: boolean },
  ) {
    try {
      const { sessionId, userId, organisationId } = client.data;

      await this.sessionService.updateParticipant(
        organisationId,
        sessionId,
        userId,
        { audioEnabled: data.audioEnable },
      );

      //notify others in the room
      client.to(sessionId).emit('participant-audio-toggled', {
        userId,
        audioEnable: data.audioEnable,
      });

      return { success: true };
    } catch (error) {
      const message = error instanceof Error ? error : 'unknown error';
      return { success: false, message };
    }
  }

  //Toggle video
  @SubscribeMessage('toggle-video')
  async handleToggleVideo(
    @ConnectedSocket() client: Socket<any, any, any, ClientData>,
    @MessageBody() data: { videoEnabled: boolean },
  ) {
    try {
      const { sessionId, userId, organisationId } = client.data;

      await this.sessionService.updateParticipant(
        organisationId,
        sessionId,
        userId,
        { videoEnabled: data.videoEnabled },
      );

      //notify others in the room
      client.to(sessionId).emit('participant-video-toggled', {
        userId,
        videoEnabled: data.videoEnabled,
      });

      return { success: true };
    } catch (error) {
      const message = error instanceof Error ? error : 'unknown error';
      return { success: false, message };
    }
  }
  //Toggle screen share
  @SubscribeMessage('toggle-screen-share')
  async handleToggleScreenShare(
    @ConnectedSocket() client: Socket<any, any, any, ClientData>,
    @MessageBody()
    data: {
      screenShareEnabled: boolean;
    },
  ) {
    try {
      const { sessionId, userId, organisationId } = client.data;

      await this.sessionService.updateParticipant(
        organisationId,
        sessionId,
        userId,
        {
          screenShareEnabled: data.screenShareEnabled,
        },
      );

      //notify others in the room
      client.to(sessionId).emit('participant-screen-share-toggled', {
        userId,
        screenShareEnabled: data.screenShareEnabled,
      });

      return { success: true };
    } catch (error) {
      const message = error instanceof Error ? error : 'unknown error';
      return { success: false, message };
    }
  }
  //Raise hand
  @SubscribeMessage('raise-hand')
  async handlRaiseHand(
    @ConnectedSocket() client: Socket<any, any, any, ClientData>,
    @MessageBody() data: { isHandRaised: boolean },
  ) {
    try {
      const { sessionId, userId, organisationId } = client.data;

      await this.sessionService.updateParticipant(
        sessionId,
        organisationId,
        userId,
        {
          isHandRaised: data.isHandRaised,
        },
      );

      //notify others in the room
      client.to(sessionId).emit('participant-hand-raised', {
        userId,
        isHandRaised: data.isHandRaised,
      });

      return { success: true };
    } catch (error) {
      const message = error instanceof Error ? error : 'unknown error';
      return { success: false, message };
    }
  }
  //chat message
  @SubscribeMessage('chat-message')
  handleChatMessage(
    @ConnectedSocket() client: Socket<any, any, any, ClientData>,
    @MessageBody()
    data: {
      message: string;
      timestamp: number;
    },
  ) {
    const { sessionId, userId } = client.data;

    //broadcast message to all in the room(including sender)
    this.server.to(sessionId).emit('chat-message', {
      userId,
      message: data.message,
      timestamp: data.timestamp,
    });

    return { success: true };
  }
  //update connectivity quality
  @SubscribeMessage('connection-quality')
  async handleConnectionQuality(
    @ConnectedSocket() client: Socket<any, any, any, ClientData>,
    @MessageBody()
    data: {
      latency: number;
      bandwidth: number;
      packetLoss: number;
    },
  ) {
    try {
      const { sessionId, userId, organisationId } = client.data;

      let quality: 'excellent' | 'good' | 'fair' | 'poor' = 'excellent';
      if (data.latency > 300 || data.packetLoss > 5) quality = 'poor';
      else if (data.latency > 150 || data.packetLoss > 2) quality = 'fair';
      else if (data.latency > 50 || data.packetLoss > 0.5) quality = 'good';

      await this.sessionService.updateParticipant(
        organisationId,
        sessionId,
        userId,
        {
          connectionQuality: quality,
        },
      );

      return { success: true, quality };
    } catch (error) {
      const message = error instanceof Error ? error : 'unknown error';
      console.error(`Error updating connection quality:`, error);
      return { success: false, error: message };
    }
  }
}
