import { Injectable, Logger } from '@nestjs/common';
import { MeetingTranscript, MeetingRecording, Meeting } from './entities/index';
import { Repository } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import { StorageService } from '../../storage/storage.service';
import { ConfigService } from '@nestjs/config';
import * as fs from 'fs';
import * as path from 'path';
import { v4 as uuid } from 'uuid';
import {
  eTRANSCRIPT_STATUS,
  eRECORDING_STATUS,
} from '../../common/enums/meeting.enum';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import axios from 'axios';

interface WhisperResponse {
  text: string;
  language: string;
  duration: number;
  segments: Array<{
    id: number;
    seek: number;
    start: number;
    end: number;
    text: string;
    avg_logprob: number;
    no_speech_prob: number;
  }>;
}

@Injectable()
export class TranscriptionService {
  private readonly logger = new Logger(TranscriptionService.name);
  private readonly openaiApiKey: string;

  constructor(
    @InjectRepository(MeetingTranscript)
    private transcriptRepo: Repository<MeetingTranscript>,
    @InjectRepository(MeetingRecording)
    private recordingRepo: Repository<MeetingRecording>,
    @InjectRepository(Meeting)
    private meetingRepo: Repository<Meeting>,
    private storageService: StorageService,
    private configService: ConfigService,
  ) {
    this.openaiApiKey = this.configService.getOrThrow<string>('OPENAI_API_KEY');
  }

  // Helper: Format seconds to VTT timestamp (00:00:00.000)
  private formatVTTTime(seconds: number): string {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = Math.floor(seconds % 60);
    const ms = Math.floor((seconds % 1) * 1000);

    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}.${ms.toString().padStart(3, '0')}`;
  }

  //Helper: Format seconds to SRT timestamp
  private formatSRTTime(seconds: number): string {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = Math.floor(seconds % 60);
    const ms = Math.floor((seconds % 1) * 1000);

    return `${h.toString().padStart(2, '0')}: ${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}:${ms.toString().padStart(3, '0')}`;
  }

  /**
   * Start transcription for a recording using OpenAI Whisper
   */
  async transcribeRecording(
    organisationId: string,
    recordingId: string,
    options?: {
      language?: string;
      detectSpeakers?: boolean;
    },
  ): Promise<MeetingTranscript> {
    // Verify recording exists and is complete
    const recording = await this.recordingRepo.findOne({
      where: { recordingId, organisationId },
      relations: ['meeting'],
    });

    if (!recording) {
      throw new NotFoundException('Recording not found');
    }

    if (recording.status !== eRECORDING_STATUS.COMPLETED) {
      throw new BadRequestException(
        'Recording must be completed before transcription',
      );
    }

    if (!recording.blobName) {
      throw new BadRequestException('Recording has no file associated');
    }

    // Check if transcription already exists
    const existingTranscript = await this.transcriptRepo.findOne({
      where: { recordingId, organisationId },
    });

    if (
      existingTranscript &&
      existingTranscript.status === eTRANSCRIPT_STATUS.COMPLETED
    ) {
      throw new BadRequestException(
        'Transcription already exists for this recording',
      );
    }

    // Create transcript record
    const transcript = this.transcriptRepo.create({
      meetingId: recording.meetingId,
      sessionId: recording.sessionId,
      recordingId: recording.recordingId,
      organisationId,
      status: eTRANSCRIPT_STATUS.PROCESSING,
      language: options?.language || 'en',
      transcriptionService: 'whisper',
      modelVersion: 'whisper-1',
      segments: [],
      processingDetails: {
        progress: 0,
        stage: 'initializing',
      },
    });

    await this.transcriptRepo.save(transcript);

    // Process transcription asynchronously
    this.processTranscription(transcript, recording, options).catch((error) => {
      this.logger.error(`Transcription failed for ${recordingId}:`, error);
    });

    return transcript;
  }

  /**
   * Process transcription with Whisper API (async)
   */
  private async processTranscription(
    transcript: MeetingTranscript,
    recording: MeetingRecording,
    options?: { language?: string; detectSpeakers?: boolean },
  ): Promise<void> {
    try {
      // Update progress
      await this.updateTranscriptProgress(
        transcript.transcriptId,
        10,
        'downloading_audio',
      );

      // Download audio file from storage
      if (!recording.blobName) {
        throw new BadRequestException('Recording has no file URL');
      }
      const audioBuffer = await this.downloadAudioFile(recording.blobName);

      await this.updateTranscriptProgress(
        transcript.transcriptId,
        30,
        'sending_to_whisper',
      );

      // Call Whisper API
      const whisperResponse = await this.callWhisperAPI(
        audioBuffer,
        options?.language,
      );

      await this.updateTranscriptProgress(
        transcript.transcriptId,
        70,
        'processing_segments',
      );

      // Convert Whisper segments to our format
      const segments = whisperResponse.segments.map((seg, index) => ({
        id: uuid(),
        startTime: seg.start,
        endTime: seg.end,
        speaker: {
          name: options?.detectSpeakers
            ? `Speaker ${(index % 4) + 1}`
            : 'Unknown',
          confidence: 1 - seg.no_speech_prob,
        },
        text: seg.text.trim(),
        confidence: Math.exp(seg.avg_logprob), // Convert log prob to probability
        isEdited: false,
      }));

      // Update transcript with results
      transcript.segments = segments;
      transcript.fullText = whisperResponse.text;
      transcript.language = whisperResponse.language;
      transcript.status = eTRANSCRIPT_STATUS.COMPLETED;
      transcript.processingDetails = {
        progress: 100,
        stage: 'completed',
        processingTime: whisperResponse.duration,
      };

      await this.transcriptRepo.save(transcript);

      // Generate AI summary if segments exist
      if (segments.length > 0) {
        await this.generateAISummary(
          transcript.transcriptId,
          transcript.organisationId,
        );
      }
    } catch (error) {
      // Mark as failed
      const errorMessage =
        error instanceof Error ? error.message : String(error);
      transcript.status = eTRANSCRIPT_STATUS.FAILED;
      transcript.processingDetails = {
        progress: 0,
        stage: 'failed',
        error: errorMessage,
      };
      await this.transcriptRepo.save(transcript);
      throw error;
    }
  }

  /**
   * Call OpenAI Whisper API
   */
  private async callWhisperAPI(
    audioBuffer: Buffer,
    language?: string,
  ): Promise<WhisperResponse> {
    if (!this.openaiApiKey) {
      throw new BadRequestException('OpenAI API key not configured');
    }

    // Dynamic import for fetch in Node.js
    const fetch = (await import('node-fetch')).default;
    const FormData = (await import('form-data')).default;
    const formData = new FormData();

    // Create a temporary file for the audio
    const tempPath = path.join('/tmp', `audio_${Date.now()}.webm`);
    fs.writeFileSync(tempPath, audioBuffer);

    formData.append('file', fs.createReadStream(tempPath));
    formData.append('model', 'whisper-1');
    formData.append('response_format', 'verbose_json');

    if (language) {
      formData.append('language', language);
    }

    try {
      const response = await fetch(
        'https://api.openai.com/v1/audio/transcriptions',
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${this.openaiApiKey}`,
            ...formData.getHeaders(),
          },
          body: formData,
        },
      );

      if (!response.ok) {
        const error = await response.text();
        throw new Error(`Whisper API error: ${error}`);
      }

      return (await response.json()) as WhisperResponse;
    } finally {
      // Cleanup temp file
      if (fs.existsSync(tempPath)) {
        fs.unlinkSync(tempPath);
      }
    }
  }

  /**
   * Download audio file from storage URL
   */
  private async downloadAudioFile(blobName: string): Promise<Buffer> {
    if (!blobName) {
      throw new Error('Cannot download file: blobName is missing');
    }

    try {
      //get a temporary download url from Azure
      const downloadUrl = await this.storageService.getDownloadUrl(blobName);

      const response = await axios.get(downloadUrl, {
        responseType: 'arraybuffer',
      });

      return Buffer.from(response.data);
    } catch (error) {
      this.logger.error(`Failed to download audio file for blob "${blobName}":`, error);
      throw new Error('Could not download audio file for transcription.');
    }
  }

  /**
   * Update transcript progress
   */
  private async updateTranscriptProgress(
    transcriptId: string,
    progress: number,
    stage: string,
  ): Promise<void> {
    await this.transcriptRepo.update(transcriptId, {
      processingDetails: { progress, stage },
    });
  }

  /**
   * Generate AI summary using GPT
   */
  async generateAISummary(
    transcriptId: string,
    organisationId: string,
  ): Promise<MeetingTranscript> {
    const transcript = await this.transcriptRepo.findOne({
      where: { transcriptId, organisationId },
    });

    if (!transcript || !transcript.fullText) {
      throw new NotFoundException('Transcript not found or has no text');
    }

    if (!this.openaiApiKey) {
      this.logger.warn('OpenAI API key not configured, skipping summary');
      return transcript;
    }

    try {
      const response: Response = await fetch(
        'https://api.openai.com/v1/chat/completions',
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${this.openaiApiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model: 'gpt-4o-mini',
            messages: [
              {
                role: 'system',
                content: `You are a meeting assistant. Analyze the transcript and provide:
1. A concise summary (2-3 paragraphs)
2. Key discussion points (bullet points)
3. Action items with assignees if mentioned

Format as JSON: { "summary": string, "keyPoints": [{point: string}], "actionItems": [{description: string, assignee?: string}] }`,
              },
              {
                role: 'user',
                content: `Meeting transcript:\n\n${transcript.fullText.substring(0, 10000)}`,
              },
            ],
            temperature: 0.3,
          }),
        },
      );

      if (!response.ok) {
        throw new Error(`GPT API error: ${await response.text()}`);
      }

      const data = (await response.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      const content = data.choices?.[0]?.message?.content;

      if (content && typeof content === 'string') {
        try {
          const parsed = JSON.parse(content) as {
            summary?: string;
            keyPoints?: Array<{ point?: string }>;
            actionItems?: Array<{ description?: string; assignee?: string }>;
          };
          transcript.aiSummary = parsed.summary;
          transcript.keyPoints = parsed.keyPoints?.map(
            (kp: { point?: string } | string, idx: number) => ({
              point: typeof kp === 'string' ? kp : kp.point || '',
              timestamp: 0,
              confidence: 0.9,
            }),
          );
          transcript.detectedActionItems = parsed.actionItems?.map(
            (ai: { description?: string; assignee?: string }) => ({
              description: ai.description || '',
              assignee: ai.assignee,
              timestamp: 0,
              confidence: 0.85,
            }),
          );
        } catch {
          // If JSON parsing fails, use raw content as summary
          transcript.aiSummary = content;
        }
      }

      await this.transcriptRepo.save(transcript);
      return transcript;
    } catch (error) {
      this.logger.error(`Failed to generate AI summary: ${error}`);
      return transcript;
    }
  }

  /**
   * Get transcript by ID
   */
  async getTranscript(
    organisationId: string,
    transcriptId: string,
  ): Promise<MeetingTranscript> {
    const transcript = await this.transcriptRepo.findOne({
      where: { transcriptId, organisationId },
      relations: ['meeting', 'recording'],
    });

    if (!transcript) {
      throw new NotFoundException('Transcript not found');
    }

    return transcript;
  }

  /**
   * Get all transcripts for a meeting
   */
  async getMeetingTranscripts(
    organisationId: string,
    meetingId: string,
  ): Promise<MeetingTranscript[]> {
    return this.transcriptRepo.find({
      where: { meetingId, organisationId },
      relations: ['recording'],
      order: { createdAt: 'DESC' },
    });
  }

  /**
   * Edit a transcript segment
   */
  async editSegment(
    organisationId: string,
    transcriptId: string,
    segmentId: string,
    newText: string,
    speakerName?: string,
  ): Promise<MeetingTranscript> {
    const transcript = await this.transcriptRepo.findOne({
      where: { transcriptId, organisationId },
    });

    if (!transcript) {
      throw new NotFoundException('Transcript not found');
    }

    const segmentIndex = transcript.segments.findIndex(
      (s) => s.id === segmentId,
    );
    if (segmentIndex === -1) {
      throw new NotFoundException('Segment not found');
    }

    // Update segment
    transcript.segments[segmentIndex].text = newText;
    transcript.segments[segmentIndex].isEdited = true;

    if (speakerName) {
      transcript.segments[segmentIndex].speaker.name = speakerName;
    }

    // Rebuild full text
    transcript.fullText = transcript.segments.map((s) => s.text).join(' ');

    return await this.transcriptRepo.save(transcript);
  }

  /**
   * Export transcript as VTT subtitle file
   */
  async exportAsVTT(
    organisationId: string,
    transcriptId: string,
  ): Promise<string> {
    const transcript = await this.getTranscript(organisationId, transcriptId);

    let vtt = 'WEBVTT\n\n';

    transcript.segments.forEach((segment, index) => {
      const startTime = this.formatVTTTime(segment.startTime);
      const endTime = this.formatVTTTime(segment.endTime);

      vtt += `${index + 1}\n`;
      vtt += `${startTime} --> ${endTime}\n`;
      vtt += `<v ${segment.speaker.name}>${segment.text}\n\n`;
    });

    return vtt;
  }

  /**
   * Export transcript as SRT subtitle file
   */
  async exportAsSRT(
    organisationId: string,
    transcriptId: string,
  ): Promise<string> {
    const transcript = await this.getTranscript(organisationId, transcriptId);

    let srt = '';

    transcript.segments.forEach((segment, index) => {
      const startTime = this.formatSRTTime(segment.startTime);
      const endTime = this.formatSRTTime(segment.endTime);

      srt += `${index + 1}\n`;
      srt += `${startTime} --> ${endTime}\n`;
      srt += `${segment.speaker.name}: ${segment.text}\n\n`;
    });

    return srt;
  }

  /**
   * Export transcript as JSON
   */
  async exportAsJSON(
    organisationId: string,
    transcriptId: string,
  ): Promise<object> {
    const transcript = await this.getTranscript(organisationId, transcriptId);

    return {
      meetingId: transcript.meetingId,
      recordingId: transcript.recordingId,
      language: transcript.language,
      duration:
        transcript.segments.length > 0
          ? transcript.segments[transcript.segments.length - 1].endTime
          : 0,
      fullText: transcript.fullText,
      segments: transcript.segments.map((s) => ({
        start: s.startTime,
        end: s.endTime,
        speaker: s.speaker.name,
        text: s.text,
      })),
      summary: transcript.aiSummary,
      keyPoints: transcript.keyPoints,
      actionItems: transcript.detectedActionItems,
    };
  }

  /**
   * Delete transcript
   */
  async deleteTranscript(
    organisationId: string,
    transcriptId: string,
  ): Promise<void> {
    const transcript = await this.transcriptRepo.findOne({
      where: { transcriptId, organisationId },
    });

    if (!transcript) {
      throw new NotFoundException('Transcript not found');
    }

    // Delete exported file if exists
    if (transcript.fileUrl) {
      try {
        await this.storageService.deleteFile(transcript.fileUrl);
      } catch (error) {
        const message = error instanceof Error ? error : 'unknown error';
        this.logger.warn(`Failed to delete transcript file: ${message}`);
      }
    }

    await this.transcriptRepo.delete(transcriptId);
  }

  /**
   * Search within transcript
   */
  async searchTranscript(
    organisationId: string,
    transcriptId: string,
    query: string,
  ): Promise<{ segment: any; matchIndex: number }[]> {
    const transcript = await this.getTranscript(organisationId, transcriptId);
    const results: { segment: any; matchIndex: number }[] = [];
    const lowerQuery = query.toLowerCase();

    transcript.segments.forEach((segment) => {
      const matchIndex = segment.text.toLowerCase().indexOf(lowerQuery);
      if (matchIndex !== -1) {
        results.push({ segment, matchIndex });
      }
    });

    return results;
  }
}
