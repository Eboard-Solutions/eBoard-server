import {
  BadRequestException,
  ForbiddenException,
  HttpCode,
  HttpStatus,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { Organisation } from './entities/organisation.entity';
import { User } from '../users/entities/user.entity';
import { RegisterOrganisationDto } from './dto/register-organisation.dto';
import { OrgStatus, UserStatus } from '../../common/enums/status.enum';
import { eROLE } from '../../common/enums/role.enums';
import { ApproveOrganisationDto } from './dto/approve-organisation.dto';
import { UpdateOrganisationDto } from './dto/update-organisation.dto';
import { EmailService } from '../email/email.service';
import { plainToInstance } from 'class-transformer';
import { OrganisationResponseDto, OrganisationListResponseDto } from './dto/organisation-response.dto';
import { ResponseObject } from '../../common/api-response.model';
import { CacheInvalidators } from '../../common/helper/cache/cacheInvalidator.helper';
import { CacheKeys } from '../../common/helper/cache/chacheKeys.helper';

function generateOrgCode(): string {
  const characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  const codeLength = 8;
  let orgCode = '';
  for (let i = 0; i < codeLength; i++) {
    const randomIndex = Math.floor(Math.random() * characters.length);
    orgCode += characters[randomIndex];
  }
  return orgCode;
}

@Injectable()
export class OrganisationsService {
  constructor(
    @InjectRepository(Organisation)
    private readonly orgRepo: Repository<Organisation>,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    private readonly emailService: EmailService,
    private dataSource: DataSource,
    private cacheInvalidator: CacheInvalidators
  ) { }

  // ── Register organisation ──────────────────────────────────────────────────
  async registerOrganisation(
    userId: string,
    dto: RegisterOrganisationDto,
  ): Promise<{ message: string; organisationId: string }> {
    if (!userId) {
      throw new BadRequestException('User ID is required');
    }

    const user = await this.userRepo.findOne({
      where: { userId },
      select: [
        'userId',
        'email',
        'role',
        'organisationId',
        'status',
        'firstName',
        'lastName',
      ],
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (user.role !== eROLE.ORG_ADMIN) {
      throw new BadRequestException(
        'Only organisation admins can register an organisation',
      );
    }

    if (user.organisationId) {
      throw new BadRequestException(
        'You are already associated with an organisation',
      );
    }

    const existsOrg = await this.orgRepo.findOne({
      where: { organisationName: dto.organisationName },
    });

    if (existsOrg) {
      throw new BadRequestException('Organisation name already exists');
    }

    const newOrganisation = this.orgRepo.create({
      organisationName: dto.organisationName,
      description: dto.description,
      address: dto.address,
      OrgEmail: dto.OrgEmail,
      phoneNumber: dto.phoneNumber,
      websiteUrl: dto.websiteUrl,
      logoUrl: dto.logoUrl,
      orgCode: null,
      status: OrgStatus.PENDING,
    });

    const savedOrg = await this.orgRepo.save(newOrganisation);

    // Link user to the new organisation
    await this.userRepo.update(
      { userId },
      {
        organisationId: savedOrg.organisationId,
        status: UserStatus.PENDING,
      },
    );

    console.log(
      `Organisation registered: ${dto.organisationName} by ${user.email} (status: PENDING)`,
    );

    // Notify super admins
    const superAdmins = await this.userRepo.find({
      where: { role: eROLE.SUPER_ADMIN, status: UserStatus.ACTIVE },
      select: ['email', 'firstName'],
    });

    this.emailService
      .sendOrgPendingApproval(
        superAdmins.map((sa) => ({ email: sa.email, name: sa.firstName })),
        {
          orgName: dto.organisationName,
          adminName: `${user.firstName} ${user.lastName}`,
          adminEmail: user.email,
        },
      )
      .catch((err) =>
        console.error('Failed to send org pending approval email:', err),
      );

      await this.cacheInvalidator.invalidate(CacheKeys.organisationBaseKey)


    return {
      message: 'Organization registered successfully. Awaiting admin approval.',
      organisationId: savedOrg.organisationId,
    };
  }

  // ── Approve / Reject organisation ─────────────────────────────────────────
  async approveOrganisation(
    superAdminId: string,
    organisationId: string,
    dto: ApproveOrganisationDto,
  ): Promise<{ message: string; orgCode?: string }> {
    const superAdmin = await this.userRepo.findOne({
      where: { userId: superAdminId, role: eROLE.SUPER_ADMIN },
    });

    if (!superAdmin) {
      throw new ForbiddenException('Only super admins can approve organisations');
    }

    const organisation = await this.orgRepo.findOne({
      where: { organisationId },
      relations: ['users'],
    });

    if (!organisation) {
      throw new NotFoundException('Organisation not found');
    }

    if (organisation.status !== OrgStatus.PENDING) {
      throw new BadRequestException(
        `Organisation is already ${organisation.status.toLowerCase()}`,
      );
    }

    if (dto.status === OrgStatus.REJECTED && !dto.rejectionReason) {
      throw new BadRequestException('Rejection reason is required');
    }

    let orgCode: string | null = null;

    if (dto.status === OrgStatus.APPROVED) {
      orgCode = generateOrgCode();

      await this.orgRepo.update(organisationId, {
        status: OrgStatus.APPROVED,
        orgCode,
        approvedBy: superAdminId,
        approvedAt: new Date(),
      });

      await this.userRepo.update(
        { organisationId, role: eROLE.ORG_ADMIN },
        { status: UserStatus.ACTIVE },
      );

      const orgAdmins = organisation.users.filter(
        (u) => u.role === eROLE.ORG_ADMIN,
      );

      for (const admin of orgAdmins) {
        this.emailService
          .sendOrgApproved(
            { email: admin.email, name: admin.firstName },
            {
              adminName: admin.firstName,
              orgName: organisation.organisationName,
              orgCode,
            },
          )
          .catch((err) =>
            console.error('Failed to send org approved email:', err),
          );
      }

      await this.cacheInvalidator.invalidate(CacheKeys.organisationBaseKey)

      return { message: 'Organisation approved successfully', orgCode };
    } else {
      await this.orgRepo.update(organisationId, {
        status: OrgStatus.REJECTED,
        rejectionReason: dto.rejectionReason,
        approvedBy: superAdminId,
        approvedAt: new Date(),
      });

      const orgAdmins = organisation.users.filter(
        (u) => u.role === eROLE.ORG_ADMIN,
      );

      for (const admin of orgAdmins) {
        this.emailService
          .sendOrgRejected(
            { email: admin.email, name: admin.firstName },
            {
              adminName: admin.firstName,
              orgName: organisation.organisationName,
              rejectionReason: dto.rejectionReason,
            },
          )
          .catch((err) =>
            console.error('Failed to send org rejected email:', err),
          );
      }

      return { message: 'Organisation rejected successfully' };
    }
  }

  // ── Get pending organisations ──────────────────────────────────────────────
  async getPendingOrganisations(): Promise<ResponseObject<OrganisationListResponseDto[]>> {
    const orgs = await this.orgRepo.find({
      where: { status: OrgStatus.PENDING },
      relations: ['users'],
      order: { createdAt: 'DESC' },
    });

    const orgDtos = plainToInstance(OrganisationListResponseDto, orgs, {
      excludeExtraneousValues: true,
    });

    return new ResponseObject({
      statusCode: HttpStatus.OK,
      message: 'Pending organisations retrieved successfully',
      data: orgDtos,
    });
  }

  // ── Get organisation by ID ─────────────────────────────────────────────────
  // FIX: Query by organisationId only — do NOT filter by users relation.
  // The old query `where: { organisationId, users: { userId } }` caused TypeORM
  // to INNER JOIN users and return null whenever the join produced no rows,
  // even though the org existed. The caller (controller) already enforces
  // ownership, so filtering here is both wrong and redundant.
  async getOrganisation(organisationId: string): Promise<ResponseObject<OrganisationResponseDto>> {
    const org = await this.orgRepo.findOne({
      where: { organisationId },
      relations: ['users'],
    });

    if (!org) throw new NotFoundException('Organisation not found');

    const orgDtos = plainToInstance(OrganisationResponseDto, org, {
      excludeExtraneousValues: true,
    });

    return new ResponseObject({
      statusCode: HttpStatus.OK,
      message: 'organisation retrieved successfully',
      data: orgDtos,
    })
  }

  // ── Get all organisations ──────────────────────────────────────────────────
  async findAll(
    page: number = 1,
    limit: number = 10,
  ): Promise<ResponseObject<OrganisationListResponseDto[]>> {
    const skip = (page - 1) * limit;

    const [orgs, total] = await this.orgRepo.findAndCount({
      relations: ['users'],
      take: limit,
      skip: skip,
      order: { createdAt: 'DESC' },
    });

    const totalPages = Math.ceil(total / limit);

    const orgDtos = plainToInstance(OrganisationListResponseDto, orgs, {
      excludeExtraneousValues: true,
    });

    return new ResponseObject({
      statusCode: HttpStatus.OK,
      message: 'Organisations retrieved successfully',
      data: orgDtos,
      pageInfo: {
        totalRecords: total,
        totalPages,
        currentPage: page,
        isLast: page >= totalPages,
      },
    });
  }

  // ── Update organisation ────────────────────────────────────────────────────
  // FIX: Same bug as getOrganisation — removed `users: { userId }` from where.
  async updateOrganisation(
    organisationId: string,
    updateDto: UpdateOrganisationDto,
  ): Promise<OrganisationResponseDto> {
    const org = await this.orgRepo.findOne({
      where: { organisationId },
      relations: ['users'],
    });

    if (!org) throw new NotFoundException('Organisation not found');

    const fieldsToUpdate = Object.keys(updateDto).filter(
      (key) => updateDto[key] !== undefined,
    );

    if (fieldsToUpdate.length === 0) {
      throw new BadRequestException('No fields provided for update');
    }

    await this.orgRepo.update(organisationId, updateDto);

    const updatedOrg = await this.orgRepo.findOne({
      where: { organisationId },
      relations: ['users'],
    });

    if (!updatedOrg) {
      throw new NotFoundException('Organisation not found after update');
    }

    await this.cacheInvalidator.invalidate(CacheKeys.organisationBaseKey)

    return plainToInstance(OrganisationResponseDto, updatedOrg, {
      excludeExtraneousValues: true,
    });
  }

  // ── Delete organisation ────────────────────────────────────────────────────
  async deleteOrganisation(organisationId: string): Promise<void> {
    const org = await this.orgRepo.findOneBy({ organisationId });

    if (!org) {
      throw new NotFoundException('Organisation not found');
    }

    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      await queryRunner.manager.delete(User, { organisationId });
      await queryRunner.manager.delete(Organisation, { organisationId });
      await queryRunner.commitTransaction();
      console.log(
        `Organisation ${org.organisationName} and its users have been deleted.`,
      );

    await this.cacheInvalidator.invalidate(CacheKeys.organisationBaseKey)

    } catch (error) {
      await queryRunner.rollbackTransaction();
      console.error('Error deleting organisation:', error);
      throw new BadRequestException('Failed to delete organisation');
    } finally {
      await queryRunner.release();
    }
  }
}