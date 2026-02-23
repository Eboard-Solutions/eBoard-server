import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  MessageBody,
  ConnectedSocket,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

@WebSocketGateway({
  cors: {
    origin: '*',
  },
  namespace: '/meetings',
})
export class MeetingsGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private activeMeetings: Map<string, Set<string>> = new Map();

  handleConnection(client: Socket) {
    console.log(`Client connected: ${client.id}`);
  }

  handleDisconnect(client: Socket) {
    console.log(`Client disconnected: ${client.id}`);
    // Remove client from all meeting rooms
    this.activeMeetings.forEach((clients, meetingId) => {
      if (clients.has(client.id)) {
        clients.delete(client.id);
        client.leave(meetingId);
      }
    });
  }

  @SubscribeMessage('joinMeeting')
  handleJoinMeeting(
    @MessageBody() data: { meetingId: string },
    @ConnectedSocket() client: Socket,
  ) {
    const { meetingId } = data;
    client.join(meetingId);

    if (!this.activeMeetings.has(meetingId)) {
      this.activeMeetings.set(meetingId, new Set());
    }
    this.activeMeetings.get(meetingId)?.add(client.id);

    // Notify others in the meeting
    client.to(meetingId).emit('participantJoined', {
      clientId: client.id,
      meetingId,
      timestamp: new Date().toISOString(),
    });

    return { meetingId, clientId: client.id };
  }

  @SubscribeMessage('leaveMeeting')
  handleLeaveMeeting(
    @MessageBody() data: { meetingId: string },
    @ConnectedSocket() client: Socket,
  ) {
    const { meetingId } = data;
    client.leave(meetingId);

    this.activeMeetings.get(meetingId)?.delete(client.id);

    client.to(meetingId).emit('participantLeft', {
      clientId: client.id,
      meetingId,
      timestamp: new Date().toISOString(),
    });

    return { meetingId, clientId: client.id };
  }

  // Broadcast meeting state changes
  emitMeetingStateChange(meetingId: string, state: string, actorName: string) {
    this.server.to(meetingId).emit('meetingStateChanged', {
      meetingId,
      state,
      actorName,
      timestamp: new Date().toISOString(),
    });
  }

  // Broadcast agenda item changes
  emitAgendaItemChange(meetingId: string, action: string, item: any, actorName: string) {
    this.server.to(meetingId).emit('agendaItemChanged', {
      meetingId,
      action,
      item,
      actorName,
      timestamp: new Date().toISOString(),
    });
  }

  // Broadcast decision changes
  emitDecisionChange(meetingId: string, action: string, decision: any, actorName: string) {
    this.server.to(meetingId).emit('decisionChanged', {
      meetingId,
      action,
      decision,
      actorName,
      timestamp: new Date().toISOString(),
    });
  }

  // Broadcast vote changes
  emitVoteChange(meetingId: string, decisionId: string, vote: any) {
    this.server.to(meetingId).emit('voteChanged', {
      meetingId,
      decisionId,
      vote,
      timestamp: new Date().toISOString(),
    });
  }

  // Broadcast action item changes
  emitActionItemChange(meetingId: string, action: string, actionItem: any, actorName: string) {
    this.server.to(meetingId).emit('actionItemChanged', {
      meetingId,
      action,
      actionItem,
      actorName,
      timestamp: new Date().toISOString(),
    });
  }

  // Broadcast note changes
  emitNoteChange(meetingId: string, action: string, note: any, actorName: string) {
    this.server.to(meetingId).emit('noteChanged', {
      meetingId,
      action,
      note,
      actorName,
      timestamp: new Date().toISOString(),
    });
  }

  // Broadcast participant changes
  emitParticipantChange(meetingId: string, action: string, participant: any) {
    this.server.to(meetingId).emit('participantChanged', {
      meetingId,
      action,
      participant,
      timestamp: new Date().toISOString(),
    });
  }
}
