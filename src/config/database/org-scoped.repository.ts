import { FindOptionsWhere, ObjectLiteral, Repository } from 'typeorm';

//abstract repository scoped to an organisation
export abstract class OrgScopedRepository<T extends ObjectLiteral> {
  constructor(protected readonly repo: Repository<T>) {}

  //add organisationId to where clause
  protected scope(
    organisationId: string,
    where: FindOptionsWhere<T> = {},
  ): FindOptionsWhere<T> {
    return {
      ...where,
      organisationId,
    };
  }

  //find all entities scoped to an organisation
  async findAll(organisationId: string) {
    return this.repo.find({
      where: this.scope(organisationId),
    });
  }

  //find one entity scoped to an organisation
  async findOne(organisationId: string, where: FindOptionsWhere<T>) {
    return this.repo.findOne({
      where: this.scope(organisationId, where),
    });
  }

  //create entity scoped to an organisation
  async create(organisationId: string, data: Partial<T>) {
    const entity = this.repo.create({
      ...data,
      organisationId,
    } as unknown as T);

    return this.repo.save(entity);
  }

  //update entity scoped to an organisation
  async update(
    organisationId: string,
    idField: keyof T,
    idValue: T[keyof T],
    data: Partial<T>,
  ) {
    const where = { [idField]: idValue } as FindOptionsWhere<T>;
    const result = await this.repo.update(
      this.scope(organisationId, where),
      data,
    );

    if (!result.affected) {
      throw new Error('Entity not found or not updated');
    }
  }
}
