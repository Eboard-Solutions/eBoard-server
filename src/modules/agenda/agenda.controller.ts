import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  ParseUUIDPipe,
  HttpStatus,
  UseInterceptors,
} from '@nestjs/common';
import { AgendaService } from './agenda.service';
import {
  CreateAgendaDto,
  UpdateAgendaDto,
  CreateAgendaItemDto,
  UpdateAgendaItemDto,
  ReorderItemsDto,
} from './dto';
import {
  GetUser,
  RequestWithUser,
} from '../auth/decorators/get-user.decorator';
import {
  ApiBearerAuth,
  ApiTags,
  ApiOperation,
  ApiQuery,
} from '@nestjs/swagger';
import { eAGENDA_STATUS } from '../../common/enums/meeting.enum';
import { ResponseObject } from '../../common/api-response.model';
import { eROLE } from '../../common/enums/role.enums';
import { Roles } from '../auth/decorators/roles.decorator';
import { CacheInterceptor } from '@nestjs/cache-manager';
import { CacheKeys } from 'src/common/helper/cache/chacheKeys.helper';
import { Cached } from 'src/common/helper/cache/cache.decorator';

@ApiTags('Agenda')
@ApiBearerAuth('access-token')
@Controller('agendas')
export class AgendaController {
  constructor(private readonly agendaService: AgendaService) {}

  @Roles(eROLE.ORG_ADMIN, eROLE.SECRETARY)
  @Post()
  @ApiOperation({ summary: 'Create new agenda for a meeting' })
  async create(
    @GetUser('organisationId') organisationId: string,
    @GetUser('userId') userId: string,
    @Body() createDto: CreateAgendaDto,
  ) {
    return await this.agendaService.createAgenda(
      organisationId,
      userId,
      createDto,
    );
  }

  @Roles(eROLE.ORG_ADMIN, eROLE.SECRETARY, eROLE.BOARD_MEMBER)
  @Get()
  @Cached(CacheKeys.agendas)
  @ApiOperation({ summary: 'List all agendas' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'status', required: false, enum: eAGENDA_STATUS })
  async findAll(
    @GetUser() user: RequestWithUser,
    @Query('page') page?: number,
    @Query('query') query?: string,
    @Query('limit') limit?: number,
    @Query('status') status?: eAGENDA_STATUS,
  ) {
    return await this.agendaService.findAll(user, query, status, page, limit);
  }

  @Get('meeting/:meetingId')
  @Cached(CacheKeys.agendaByMeeting(':meetingId'))
  @ApiOperation({ summary: 'Get agenda by meeting ID' })
  @Roles(eROLE.ORG_ADMIN, eROLE.SECRETARY, eROLE.BOARD_MEMBER)
  async findByMeeting(
    @GetUser('organisationId') organisationId: string,
    @Param('meetingId', ParseUUIDPipe) meetingId: string,
  ) {
    return await this.agendaService.findByMeeting(organisationId, meetingId);
  }

  @Get(':agendaId')
  @Cached(CacheKeys.agenda(':agendaId'))
  @ApiOperation({ summary: 'Get agenda by ID' })
  @Roles(eROLE.ORG_ADMIN, eROLE.SECRETARY, eROLE.BOARD_MEMBER)
  async findOne(
    @GetUser('organisationId') organisationId: string,
    @Param('agendaId', ParseUUIDPipe) agendaId: string,
  ) {
    return new ResponseObject({
      statusCode: HttpStatus.OK,
      message: 'success',
      data: await this.agendaService.findOne(organisationId, agendaId),
    });
  }

  @Patch(':agendaId')
  @ApiOperation({ summary: 'Update agenda' })
  @Roles(eROLE.ORG_ADMIN, eROLE.SECRETARY)
  async update(
    @GetUser('organisationId') organisationId: string,
    @GetUser('userId') userId: string,
    @Param('agendaId', ParseUUIDPipe) agendaId: string,
    @Body() updateDto: UpdateAgendaDto,
  ) {
    return await this.agendaService.updateAgenda(
      organisationId,
      agendaId,
      userId,
      updateDto,
    );
  }

  @Delete(':agendaId')
  @ApiOperation({ summary: 'Delete agenda' })
  @Roles(eROLE.ORG_ADMIN, eROLE.SECRETARY)
  async remove(
    @GetUser('organisationId') organisationId: string,
    @GetUser('userId') userId: string,
    @Param('agendaId', ParseUUIDPipe) agendaId: string,
  ) {
    return await this.agendaService.deleteAgenda(
      organisationId,
      agendaId,
      userId,
    );
  }

  @Post(':agendaId/publish')
  @ApiOperation({ summary: 'Publish agenda' })
  @Roles(eROLE.ORG_ADMIN, eROLE.SECRETARY)
  async publish(
    @GetUser() user: RequestWithUser,
    @Param('agendaId', ParseUUIDPipe) agendaId: string,
  ) {
    return await this.agendaService.publishAgenda(user, agendaId);
  }

  // ===== AGENDA ITEM ENDPOINTS =====

  @Roles(eROLE.ORG_ADMIN, eROLE.SECRETARY, eROLE.BOARD_MEMBER)
  @Post(':agendaId/items')
  @ApiOperation({ summary: 'Add an agenda item' })
  async addItem(
    @GetUser('organisationId') organisationId: string,
    @GetUser('userId') userId: string,
    @Param('agendaId', ParseUUIDPipe) agendaId: string,
    @Body() createItemDto: CreateAgendaItemDto,
  ) {
    return await this.agendaService.addItem(
      organisationId,
      agendaId,
      userId,
      createItemDto,
    );
  }

  @Patch(':agendaId/items/:itemId')
  @ApiOperation({ summary: 'Update an agenda item' })
  @Roles(eROLE.ORG_ADMIN, eROLE.SECRETARY)
  async updateItem(
    @GetUser('organisationId') organisationId: string,
    @GetUser('userId') userId: string,
    @Param('agendaId', ParseUUIDPipe) agendaId: string,
    @Param('itemId', ParseUUIDPipe) itemId: string,
    @Body() updateItemDto: UpdateAgendaItemDto,
  ) {
    return await this.agendaService.updateItem(
      organisationId,
      agendaId,
      itemId,
      userId,
      updateItemDto,
    );
  }

  @Delete(':agendaId/items/:itemId')
  @ApiOperation({ summary: 'Delete an agenda item' })
  @Roles(eROLE.ORG_ADMIN, eROLE.SECRETARY)
  async removeItem(
    @GetUser('organisationId') organisationId: string,
    @Param('agendaId', ParseUUIDPipe) agendaId: string,
    @Param('itemId', ParseUUIDPipe) itemId: string,
  ) {
    return await this.agendaService.deleteItem(
      organisationId,
      agendaId,
      itemId,
    );
  }

  @Post(':agendaId/items/reorder')
  @ApiOperation({ summary: 'Reorder agenda items' })
  @Roles(eROLE.ORG_ADMIN, eROLE.SECRETARY)
  async reorderItems(
    @GetUser('organisationId') organisationId: string,
    @GetUser('userId') userId: string,
    @Param('agendaId', ParseUUIDPipe) agendaId: string,
    @Body() reorderDto: ReorderItemsDto,
  ) {
    return await this.agendaService.reorderItems(
      organisationId,
      agendaId,
      userId,
      reorderDto,
    );
  }

  @Post(':agendaId/items/:itemId/start')
  @ApiOperation({ summary: 'Start agenda item (during meeting)' })
  @Roles(eROLE.ORG_ADMIN, eROLE.SECRETARY, eROLE.BOARD_MEMBER)
  async startItem(
    @GetUser('organisationId') organisationId: string,
    @Param('agendaId', ParseUUIDPipe) agendaId: string,
    @Param('itemId', ParseUUIDPipe) itemId: string,
  ) {
    return await this.agendaService.startItem(organisationId, agendaId, itemId);
  }

  @Post(':agendaId/items/:itemId/complete')
  @ApiOperation({ summary: 'Complete agenda item (during meeting)' })
  @Roles(eROLE.ORG_ADMIN, eROLE.SECRETARY, eROLE.BOARD_MEMBER)
  async completeItem(
    @GetUser('organisationId') organisationId: string,
    @Param('agendaId', ParseUUIDPipe) agendaId: string,
    @Param('itemId', ParseUUIDPipe) itemId: string,
  ) {
    return await this.agendaService.completeItem(
      organisationId,
      agendaId,
      itemId,
    );
  }

  @Get(':agendaId/stats')
  @ApiOperation({ summary: 'Get agenda statistics' })
  @Roles(eROLE.ORG_ADMIN, eROLE.SECRETARY, eROLE.BOARD_MEMBER)
  async getStats(
    @GetUser('organisationId') organisationId: string,
    @Param('agendaId', ParseUUIDPipe) agendaId: string,
  ) {
    return await this.agendaService.getAgendaStats(organisationId, agendaId);
  }
}
