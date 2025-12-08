import { PrismaClient } from '../.generated';
import { getPrismaClient } from '../prisma.service';

export abstract class BaseRepository<TEntity, TPrismaModel> {
  protected prisma: PrismaClient;
  protected modelName: string;

  constructor(modelName: string) {
    this.prisma = getPrismaClient();
    this.modelName = modelName;
  }

  protected getModel(): any {
    return (this.prisma as any)[this.modelName];
  }

  async create(data: any): Promise<TEntity> {
    const result = await this.getModel().create({ data });
    return this.mapToEntity(result);
  }

  async findById(id: string): Promise<TEntity | null> {
    const result = await this.getModel().findUnique({ where: { id } });
    return result ? this.mapToEntity(result) : null;
  }

  async findMany(where?: any, orderBy?: any): Promise<TEntity[]> {
    const results = await this.getModel().findMany({ where, orderBy });
    return results.map((result: TPrismaModel) => this.mapToEntity(result));
  }

  async findFirst(where?: any, orderBy?: any): Promise<TEntity | null> {
    const result = await this.getModel().findFirst({ where, orderBy });
    return result ? this.mapToEntity(result) : null;
  }

  async update(id: string, data: any): Promise<TEntity> {
    const result = await this.getModel().update({ where: { id }, data });
    return this.mapToEntity(result);
  }

  async delete(id: string): Promise<void> {
    await this.getModel().delete({ where: { id } });
  }

  async count(where?: any): Promise<number> {
    return this.getModel().count({ where });
  }

  async transaction<T>(callback: (tx: any) => Promise<T>): Promise<T> {
    return this.prisma.$transaction(callback);
  }

  protected abstract mapToEntity(prismaModel: TPrismaModel): TEntity;
}
