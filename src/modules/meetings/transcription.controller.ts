import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { TranscriptionService } from './transcription.service';
import { GetUser } from '../auth/decorators/get-user.decorator';
import { ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { eROLE } from '../../common/enums/role.enums';
import { Roles } from '../auth/decorators/roles.decorator';
import { Public } from '../auth/decorators/public.decorator';
import { RolesGuard } from '../auth/guards';

@ApiBearerAuth('accessToken')
@UseGuards(RolesGuard) // Apply RolesGuard to the entire controller
@Controller('transcriptions')
export class TranscriptionController {
  constructor(private readonly transcriptionService: TranscriptionService) {}

  //start transcription
  @ApiOperation({ summary: 'Start transcription for a recording' })
  @Roles(eROLE.SECRETARY)
  @Post('start/:recordingId')
  async startTranscription(
    @GetUser('organisationId') organisationId: string,
    @Param('recordingId') recordingId: string,
    @Body()
    options?: {
      language?: string;
      detectSpeakers?: boolean;
    },
  ) {
    return await this.transcriptionService.transcribeRecording(
      organisationId,
      recordingId,
      options,
    );
  }

  //generate ai summary
  @ApiOperation({ summary: 'Generate AI summary for a transcription' })
  @Roles(eROLE.SECRETARY)
  @Post('summary/:transcriptionId')
  async generateSummary(
    @GetUser('organisationId') organisationId: string,
    @Param('transcriptionId') transcriptionId: string,
  ) {
    return await this.transcriptionService.generateAISummary(
      transcriptionId,
      organisationId,
    );
  }

  //get transcription by id
  @ApiOperation({ summary: 'Get transcription by ID' })
  @Get(':transcriptionId')
  async getTranscript(
    @GetUser('organisationId') organisationId: string,
    @Param('transcriptionId') transcriptId: string,
  ) {
    return await this.transcriptionService.getTranscript(
      organisationId,
      transcriptId,
    );
  }

  //get all transcriptions for a meeting
  @Roles(eROLE.SECRETARY)
  @ApiOperation({ summary: 'Get all transcriptions for a meeting' })
  @Get('meeting/:meetingId')
  async getMeetingTranscripts(
    @GetUser('organisationId') organisationId: string,
    @Param('meetingId') meetingId: string,
  ) {
    return await this.transcriptionService.getMeetingTranscripts(
      organisationId,
      meetingId,
    );
  }

  //edit a transcript segment
  @Roles(eROLE.SECRETARY)
  @ApiOperation({ summary: 'Edit a transcript segment' })
  @Post('edit/:transcriptId/segment/:segmentId')
  async editTranscriptSegment(
    @GetUser('organisationId') organisationId: string,
    @Param('transcriptId') transcriptId: string,
    @Param('segmentId') segmentId: string,
    @Body() newText: { text: string },
  ) {
    return await this.transcriptionService.editSegment(
      organisationId,
      transcriptId,
      segmentId,
      newText.text,
    );
  }

  //export transcript as VTT
  @Public()
  @ApiOperation({ summary: 'Export transcript as VTT file' })
  @Get('export/vtt/:transcriptId')
  async exportAsVTT(
    @GetUser('organisationId') organisationId: string,
    @Param('transcriptId') transcriptId: string,
  ) {
    return await this.transcriptionService.exportAsVTT(
      organisationId,
      transcriptId,
    );
  }

  //export transcript as SRT
  @Public()
  @ApiOperation({ summary: 'Export transcript as SRT file' })
  @Get('export/srt/:transcriptId')
  async exportAsSRT(
    @GetUser('organisationId') organisationId: string,
    @Param('transcriptId') transcriptId: string,
  ) {
    return await this.transcriptionService.exportAsSRT(
      organisationId,
      transcriptId,
    );
  }

  //export transcript as JSON
  @Public()
  @ApiOperation({ summary: 'Export transcript as JSON' })
  @Get('export/json/:transcriptId')
  async exportAsJSON(
    @GetUser('organisationId') organisationId: string,
    @Param('transcriptId') transcriptId: string,
  ) {
    return await this.transcriptionService.exportAsJSON(
      organisationId,
      transcriptId,
    );
  }

  //delete a transcript
  @Roles(eROLE.SECRETARY)
  @ApiOperation({ summary: 'Delete a transcript' })
  @Post('delete/:transcriptId')
  async deleteTranscript(
    @GetUser('organisationId') organisationId: string,
    @Param('transcriptId') transcriptId: string,
  ) {
    return await this.transcriptionService.deleteTranscript(
      organisationId,
      transcriptId,
    );
  }

  //search within a transcript
  @Public()
  @ApiOperation({ summary: 'Search within a transcript' })
  @Get('search/:transcriptId')
  async searchTranscript(
    @GetUser('organisationId') organisationId: string,
    @Param('transcriptId') transcriptId: string,
    @Query('query') query: string,
  ) {
    return await this.transcriptionService.searchTranscript(
      organisationId,
      transcriptId,
      query,
    );
  }
}
