import { Injectable } from '@nestjs/common';
// import { UpdateOrganisationDto } from './dto/update-organisation.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Organisation } from './entities/organisation.entity';
import { User } from '../users/entities/user.entity';
import { RegisterOrganisationDto } from './dto/register-organisation.dto';
import { OrgStatus, UserStatus } from 'src/common/enums/status.enum';
import { randomBytes } from 'crypto';
import { eROLE } from 'src/common/enums/role.enums';
import * as bcrypt from 'bcrypt';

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
    @InjectRepository(User) private readonly userRepo: Repository<User>,
  ) {}

  // Create a new organisation
  async registerOrganisation(dto: RegisterOrganisationDto) {
    const organisation = this.orgRepo.create({
      OrgName: dto.organisationName,
      orgCode: generateOrgCode(),
      status: OrgStatus.PENDING,
    });

    await this.orgRepo.save(organisation);

    const tempPassword = randomBytes(8).toString('hex');

    const adminUser = this.userRepo.create({
      firstName: dto.adminFirstName,
      lastName: dto.adminLastName,
      email: dto.adminEmail,
      role: eROLE.ORG_ADMIN,
      isOrganisationAdmin: true,
      organisationId: organisation.organisationId,
      password: await bcrypt.hash(tempPassword, 10),
      status: UserStatus.PENDING,
    });

    await this.userRepo.save(adminUser);

    //TODO: email admin + notify superAdmin
    console.log('Temp admin password:', tempPassword);

    return {
      message: 'Organisation submitted for approval',
    };
  }

  //approve organisation
  async approveOrganisation(organisationId: string) {
    const organisation = await this.orgRepo.findOneBy({ organisationId });

    if (!organisation) {
      throw new Error('Organisation not found');
    }

    organisation.status = OrgStatus.APPROVED;
    await this.orgRepo.save(organisation);

    await this.userRepo.update(
      {
        organisationId,
        isOrganisationAdmin: true,
      },
      {
        status: UserStatus.ACTIVE,
      },
    );

    return { message: 'Organisation approved successfully' };
  }

  async findAll(): Promise<Organisation[]> {
    return this.orgRepo.find();
  }

  findOne(id: number) {
    return `This action returns a #${id} organisation`;
  }

  // update(id: number, updateOrganisationDto: UpdateOrganisationDto) {
  //   return `This action updates a #${id} organisation`;
  // }

  remove(id: number) {
    return `This action removes a #${id} organisation`;
  }
}
