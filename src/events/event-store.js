export class EventStore {
  constructor(prisma) {
    if (!prisma) throw new Error('Prisma client is required');
    this.prisma = prisma;
  }

  async append({ type, aggregateId, payload = {} }) {
    return this.prisma.domainEvent.create({
      data: { type, aggregateId, payload },
    });
  }

  async listForAggregate(aggregateId) {
    return this.prisma.domainEvent.findMany({
      where: { aggregateId },
      orderBy: { createdAt: 'asc' },
      take: 50,
    });
  }
}
