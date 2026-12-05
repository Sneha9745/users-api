import { Prisma } from '@prisma/client';
import { conflict } from '../utils/http-error.js';

function parseAddress(value) {
  if (value === null || value === undefined) return value ?? null;
  if (typeof value !== 'string') return value;

  try {
    return JSON.parse(value);
  } catch {
    return value;
  }
}

function mapUser(row) {
  if (!row) return null;

  return {
    id: row.id,
    firstName: row.firstName,
    lastName: row.lastName,
    email: row.email,
    phone: row.phone,
    dateOfBirth: row.dateOfBirth
      ? row.dateOfBirth.toISOString().slice(0, 10)
      : null,
    address: parseAddress(row.address),
    role: row.role,
    passwordHash: row.passwordHash,
    githubId: row.githubId,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    avatar: row.avatar,
  };
}

function dateValue(value) {
  if (value === undefined) return undefined;
  if (value === null || value === '') return null;
  return new Date(`${String(value).slice(0, 10)}T00:00:00.000Z`);
}

function jsonValue(value) {
  if (value === undefined) return undefined;
  if (value === null) return Prisma.DbNull;
  return value;
}

function prismaData(data) {
  const result = {};
  const fields = [
    'firstName', 'lastName', 'phone', 'address',
    'role', 'passwordHash', 'githubId',
  ];

  for (const field of fields) {
    if (data[field] !== undefined) {
      result[field] =
        field === 'address' && data[field] !== null &&
        typeof data[field] === 'object'
          ? JSON.stringify(data[field])
          : data[field];
    }
  }

  if (data.email !== undefined) result.email = data.email.trim().toLowerCase();
  if (data.dateOfBirth !== undefined) result.dateOfBirth = dateValue(data.dateOfBirth);
  if (data.avatar !== undefined) result.avatar = jsonValue(data.avatar);

  return result;
}

function handlePrismaError(error) {
  if (error.code === 'P2002') {
    throw conflict('Email is already registered');
  }
  throw error;
}

export class UsersRepository {
  constructor(prisma) {
    if (!prisma) throw new Error('Prisma client is required');
    this.prisma = prisma;
  }

  async findAll() {
    const rows = await this.prisma.user.findMany({
      orderBy: { createdAt: 'desc' },
    });
    return rows.map(mapUser);
  }

  async findById(id) {
    return mapUser(await this.prisma.user.findUnique({ where: { id } }));
  }

  async findByEmail(email) {
    const normalized = String(email).trim().toLowerCase();
    return mapUser(await this.prisma.user.findUnique({
      where: { email: normalized },
    }));
  }

  async findByGithubId(githubId) {
    return mapUser(await this.prisma.user.findUnique({
      where: { githubId: String(githubId) },
    }));
  }

  async create(data) {
    try {
      return mapUser(await this.prisma.user.create({
        data: prismaData(data),
      }));
    } catch (error) {
      handlePrismaError(error);
    }
  }

  async update(id, changes) {
    const data = prismaData(changes);
    if (Object.keys(data).length === 0) return this.findById(id);

    try {
      return mapUser(await this.prisma.user.update({
        where: { id },
        data,
      }));
    } catch (error) {
      if (error.code === 'P2025') return null;
      handlePrismaError(error);
    }
  }

  async delete(id) {
    try {
      await this.prisma.user.delete({ where: { id } });
      return true;
    } catch (error) {
      if (error.code === 'P2025') return false;
      throw error;
    }
  }
}
