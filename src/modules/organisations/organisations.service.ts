import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
// import { UpdateOrganisationDto } from './dto/update-organisation.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { Organisation } from './entities/organisation.entity';
import { User } from '../users/entities/user.entity';
import { RegisterOrganisationDto } from './dto/register-organisation.dto';
import { OrgStatus, UserStatus } from 'src/common/enums/status.enum';
import { eROLE } from 'src/common/enums/role.enums';
import { ApproveOrganisationDto } from './dto/approve-organisation.dto';
import { UpdateOrganisationDto } from './dto/update-organisation.dto';
import { EmailService } from '../email/email.service';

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
  ) {}

  //register organisation
  async registerOrganisation(
    userId: string,
    dto: RegisterOrganisationDto,
  ): Promise<{ message: string; organisationId: string }> {
    //validate userId parameter
    if (!userId) {
      throw new BadRequestException('User ID is required');
    }
    //verify user is an orgAdmin with no organisation yet
    const user = await this.userRepo.findOne({
      where: { userId },
      select: [
        'userId',
        'email',
        'role',
        'organisationId',
        'status',
        'firstName',
      ],
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (user.role !== eROLE.ORG_ADMIN) {
      throw new NotFoundException(
        'Only organisation admins can register an organisation',
      );
    }

    if (user.organisationId) {
      throw new NotFoundException(
        'You are already associated with an organisation',
      );
    }

    //check if org name or email already exists
    const existsOrg = await this.orgRepo.findOne({
      where: { organisationName: dto.organisationName },
    });

    if (existsOrg) {
      throw new NotFoundException('Organisation name already exists');
    }

    //create pending organisation
    const newOrganisation = this.orgRepo.create({
      organisationName: dto.organisationName,
      description: dto.description,
      address: dto.address,
      OrgEmail: dto.OrgEmail,
      phoneNumber: dto.phoneNumber,
      websiteUrl: dto.websiteUrl,
      logoUrl: dto.logoUrl,
      orgCode: null, //to be generated upon approval
      status: OrgStatus.PENDING,
    });

    const savedOrg = await this.orgRepo.save(newOrganisation);

    //link user to organisation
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

    //TODO: send notification to superadmins for approval
    const superAdmin = await this.userRepo.find({
      where: { role: eROLE.SUPER_ADMIN, status: UserStatus.ACTIVE },
      select: ['email', 'firstName'],
    });

    this.emailService
      .sendOrgPendingApproval(
        superAdmin.map((sa) => ({ email: sa.email, name: sa.firstName })),
        {
          orgName: dto.organisationName,
          adminName: `${user.firstName} ${user.lastName}`,
          adminEmail: user.email,
        },
      )
      .catch((err) =>
        console.error('Failed to send org pending approval email:', err),
      );

    console.log(
      `Notification: New organisation registration pending approval: ${dto.organisationName}`,
    );

    return {
      message: 'Organization registered successfully. Awaiting admin approval.',
      organisationId: savedOrg.organisationId,
    };
  }

  //approve organisation
  async approveOrganisation(
    superAdminId: string,
    organisationId: string,
    dto: ApproveOrganisationDto,
  ): Promise<{ message: string; orgCode?: string }> {
    //verify superadmin
    const superAdmin = await this.userRepo.findOne({
      where: { userId: superAdminId, role: eROLE.SUPER_ADMIN },
    });

    if (!superAdmin) {
      throw new ForbiddenException(
        'Only super admins can approve organisations',
      );
    }

    //fetch organisation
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

    //validate rejection reason
    if (dto.status === OrgStatus.REJECTED && !dto.rejectionReason) {
      throw new BadRequestException('Rejection reason is required');
    }

    let orgCode: string | null = null;

    if (dto.status === OrgStatus.APPROVED) {
      //generate unique org code
      orgCode = generateOrgCode();

      //update organisation
      await this.orgRepo.update(organisationId, {
        status: OrgStatus.APPROVED,
        orgCode,
        approvedBy: superAdminId,
        approvedAt: new Date(),
      });

      //activate all org admins
      await this.userRepo.update(
        {
          organisationId,
          role: eROLE.ORG_ADMIN,
        },
        {
          status: UserStatus.ACTIVE,
        },
      );

      console.log(
        `Organisation approved: ${organisation.organisationName} (OrgCode: ${orgCode}) by ${superAdmin.email}`,
      );

      //send approval email to org admin
      const orgAdmins = organisation.users.filter(
        (u) => u.role === eROLE.ORG_ADMIN,
      );

      for (const admin of orgAdmins) {
        //TODO: send Approval email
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

        console.log(
          `Email sent to ${admin.email}: Your organisation "${organisation.organisationName}" has been approved. Your organisation code is ${orgCode}.`,
        );
      }

      return { message: 'Organisation approved successfully', orgCode };
    } else {
      //reject organisation
      await this.orgRepo.update(organisationId, {
        status: OrgStatus.REJECTED,
        rejectionReason: dto.rejectionReason,
        approvedBy: superAdminId,
        approvedAt: new Date(),
      });

      console.log(
        `Organisation rejected: ${organisation.organisationName} by ${superAdmin.email}. Reason: ${dto.rejectionReason}`,
      );

      //send rejection email to org admin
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

        //TODO: rm console in prod
        console.log(
          `Email sent to ${admin.email}: Your organisation "${organisation.organisationName}" has been rejected. Reason: ${dto.rejectionReason}.`,
        );
      }

      return { message: 'Organisation rejected successfully' };
    }
  }

  //get pending organisations
  async getPendingOrganisations(): Promise<Organisation[]> {
    return this.orgRepo.find({
      where: { status: OrgStatus.PENDING },
      relations: ['users'],
      select: [
        'organisationId',
        'organisationName',
        'description',
        'address',
        'OrgEmail',
        'phoneNumber',
        'websiteUrl',
        'createdAt',
      ],
      order: { createdAt: 'DESC' },
    });
  }

  //get organisation by id
  async getOrganisation(
    organisationId: string,
    userId: string,
  ): Promise<Organisation> {
    const org = await this.orgRepo.findOne({
      where: { organisationId, users: { userId } },
      relations: ['users'],
    });

    if (!org) throw new NotFoundException('Organisation not found');

    return org;
  }

  //get all organisations
  async findAll(): Promise<Organisation[]> {
    return this.orgRepo.find();
  }

  //update organisation
  async updateOrganisation(
    organisationId: string,
    userId: string,
    updateDto: UpdateOrganisationDto,
  ): Promise<Organisation> {
    const org = await this.orgRepo.findOne({
      where: { organisationId, users: { userId } },
    });

    if (!org) throw new NotFoundException('Organisation not found');

    //check if there are any fields to update
    const fieldsToUpdate = Object.keys(updateDto).filter(
      (key) => updateDto[key] !== undefined,
    );

    if (fieldsToUpdate.length === 0)
      throw new BadRequestException('No fields provided for update');

    await this.orgRepo.update(organisationId, updateDto);

    const updatedOrg = await this.orgRepo.findOne({
      where: { organisationId },
    });

    if (!updatedOrg)
      throw new NotFoundException('Organisation not found after update');

    return updatedOrg;
  }
  //delete database with queryrunner
  async deleteOrganisation(organisationId: string): Promise<void> {
    const org = await this.orgRepo.findOneBy({ organisationId });

    if (!org) {
      throw new NotFoundException('Organisation not found');
    }

    const queryrunner = this.dataSource.createQueryRunner();
    await queryrunner.connect();
    await queryrunner.startTransaction();

    try {
      //delete users associated with organisation
      await queryrunner.manager.delete(User, {
        organisationId: organisationId,
      });

      //delete organisation
      await queryrunner.manager.delete(Organisation, {
        organisationId: organisationId,
      });

      await queryrunner.commitTransaction();
      console.log(
        `Organisation ${org.organisationName} and its users have been deleted.`,
      );
    } catch (error) {
      await queryrunner.rollbackTransaction();
      console.error('Error deleting organisation:', error);
      throw new BadRequestException('Failed to delete organisation');
    } finally {
      await queryrunner.release();
    }
  }
}
