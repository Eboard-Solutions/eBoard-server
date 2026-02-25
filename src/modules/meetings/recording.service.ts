import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { MeetingRecording, MeetingSession, Meeting } from './entities/index';
import { StorageService } from 'src/storage/storage.service';
import { StorageDirectory } from 'src/common/enums/storage-directory.enum';
import { eRECORDING_STATUS } from 'src/common/enums/meeting.enum';

@Injectable()
export class RecordingService {
  constructor(
    @InjectRepository(MeetingRecording)
    private recordingRepo: Repository<MeetingRecording>,
    @InjectRepository(MeetingSession)
    private sessionRepo: Repository<MeetingSession>,
    @InjectRepository(Meeting)
    private meetingRepo: Repository<Meeting>,
    private storageService: StorageService,
  ) {}

  /**
   * Start recording - called when user clicks "Record" button
   */
  async startRecording(
    organisationId: string,
    sessionId: string,
    userId: string,
    title: string,
  ): Promise<MeetingRecording> {
    // Verify session exists and is active
    const session = await this.sessionRepo.findOne({
      where: { sessionId, organisationId },
      relations: ['meeting'],
    });

    if (!session) {
      throw new NotFoundException('Session not found');
    }

    // Check if already recording
    const existingRecording = await this.recordingRepo.findOne({
      where: {
        sessionId,
        status: eRECORDING_STATUS.RECORDING,
      },
    });

    if (existingRecording) {
      throw new BadRequestException('Recording already in progress');
    }

    // Create recording record
    const recording = this.recordingRepo.create({
      meetingId: session.meetingId,
      sessionId,
      organisationId,
      title: title || `${session.meeting.title} - Recording`,
      status: eRECORDING_STATUS.RECORDING,
      startedAt: new Date(),
      startedBy: userId,
    });

    return await this.recordingRepo.save(recording);
  }

  /**
   * Stop recording - called when user clicks "Stop" button
   */
  async stopRecording(
    organisationId: string,
    recordingId: string,
  ): Promise<MeetingRecording> {
    const recording = await this.recordingRepo.findOne({
      where: { recordingId, organisationId },
    });

    if (!recording) {
      throw new NotFoundException('Recording not found');
    }

    if (recording.status !== eRECORDING_STATUS.RECORDING) {
      throw new BadRequestException('Recording is not in progress');
    }

    recording.status = eRECORDING_STATUS.PROCESSING;
    recording.stoppedAt = new Date();

    // Calculate duration in seconds
    if (recording.startedAt) {
      const duration = Math.floor(
        (recording.stoppedAt.getTime() - recording.startedAt.getTime()) / 1000,
      );
      recording.duration = duration;
    }

    return await this.recordingRepo.save(recording);
  }

  /**
   * Upload recorded video blob from frontend
   */
  async uploadRecording(
    organisationId: string,
    recordingId: string,
    file: Express.Multer.File,
  ): Promise<MeetingRecording> {
    const recording = await this.recordingRepo.findOne({
      where: { recordingId, organisationId },
    });

    if (!recording) {
      throw new NotFoundException('Recording not found');
    }

    try {
      // Upload to storage using existing StorageService
      const result = await this.storageService.uploadFile(
        organisationId,
        file,
        StorageDirectory.RECORDINGS,
      );

      // Update recording with file details
      recording.fileUrl = result.url;
      recording.fileSize = file.size;
      recording.format = file.mimetype;
      recording.status = eRECORDING_STATUS.COMPLETED;

      return await this.recordingRepo.save(recording);
    } catch (error) {
      recording.status = eRECORDING_STATUS.FAILED;
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';
      recording.processingDetails = {
        progress: 0,
        stage: 'upload_failed',
        error: errorMessage,
      };
      await this.recordingRepo.save(recording);
      throw error;
    }
  }

  /**
   * Get all recordings for a meeting
   */
  async getRecordings(
    organisationId: string,
    meetingId: string,
  ): Promise<MeetingRecording[]> {
    return await this.recordingRepo.find({
      where: { meetingId, organisationId },
      relations: ['session', 'initiator'],
      order: { startedAt: 'DESC' },
    });
  }

  /**
   * Get single recording by ID
   */
  async getRecording(
    organisationId: string,
    recordingId: string,
  ): Promise<MeetingRecording> {
    const recording = await this.recordingRepo.findOne({
      where: { recordingId, organisationId },
      relations: ['session', 'meeting', 'initiator'],
    });

    if (!recording) {
      throw new NotFoundException('Recording not found');
    }

    return recording;
  }

  /**
   * Delete recording and file
   */
  async deleteRecording(
    organisationId: string,
    recordingId: string,
  ): Promise<void> {
    const recording = await this.recordingRepo.findOne({
      where: { recordingId, organisationId },
    });

    if (!recording) {
      throw new NotFoundException('Recording not found');
    }

    // Delete file from storage if it exists
    if (recording.fileUrl) {
      try {
        await this.storageService.deleteFile(recording.fileUrl);
      } catch (error) {
        console.error('Failed to delete recording file:', error);
        // Continue with deletion even if file deletion fails
      }
    }

    await this.recordingRepo.delete(recordingId);
  }

  /**
   * Update recording metadata (title, public/private)
   */
  async updateRecording(
    organisationId: string,
    recordingId: string,
    updates: { title?: string; isPublic?: boolean },
  ): Promise<MeetingRecording> {
    const recording = await this.recordingRepo.findOne({
      where: { recordingId, organisationId },
    });

    if (!recording) {
      throw new NotFoundException('Recording not found');
    }

    if (updates.title) recording.title = updates.title;
    if (updates.isPublic !== undefined) recording.isPublic = updates.isPublic;

    return await this.recordingRepo.save(recording);
  }
}
