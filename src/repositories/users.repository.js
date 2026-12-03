
import { conflict } from '../utils/http-error.js';
import { mapUserFromDb, mapUserToDb } from '../db/mappers.js';

export class UsersRepository {
  constructor(pool) {
    this.pool = pool;
  }

  async findAll() {
    const result = await this.pool.query(
      'SELECT * FROM users ORDER BY created_at DESC',
    );
    return result.rows.map(mapUserFromDb);
  }

  async findById(id) {
    const result = await this.pool.query(
      'SELECT * FROM users WHERE id = $1',
      [id],
    );
    return mapUserFromDb(result.rows[0]);
  }

  async findByEmail(email) {
    const result = await this.pool.query(
      'SELECT * FROM users WHERE LOWER(email) = LOWER($1)',
      [email],
    );
    return mapUserFromDb(result.rows[0]);
  }

  async findByGithubId(githubId) {
    const result = await this.pool.query(
      'SELECT * FROM users WHERE github_id = $1',
      [String(githubId)],
    );
    return mapUserFromDb(result.rows[0]);
  }

  async create(data) {
    const user = mapUserToDb(data);
    const columns = Object.keys(user);
    const values = Object.values(user);
    const placeholders = columns.map((_, index) => `$${index + 1}`);

    try {
      const result = await this.pool.query(
        `INSERT INTO users (${columns.join(', ')})
         VALUES (${placeholders.join(', ')})
         RETURNING *`,
        values,
      );
      return mapUserFromDb(result.rows[0]);
    } catch (error) {
      if (error.code === '23505') {
        throw conflict('Email is already registered');
      }
      throw error;
    }
  }

  async update(id, changes) {
    const user = mapUserToDb(changes);

    const columnMap = {
      firstName: 'first_name',
      lastName: 'last_name',
      email: 'email',
      phone: 'phone',
      dateOfBirth: 'date_of_birth',
      address: 'address',
      role: 'role',
      passwordHash: 'password_hash',
      githubId: 'github_id',
      avatar: 'avatar',
    };

    const fields = Object.keys(changes).filter(
      (key) => key in columnMap,
    );

    if (fields.length === 0) {
      return this.findById(id);
    }

    const values = fields.map((key) => user[columnMap[key]]);

    const assignments = fields.map(
      (key, index) => `${columnMap[key]} = $${index + 1}`,
    );

    values.push(id);

    try {
      const result = await this.pool.query(
        `UPDATE users
         SET ${assignments.join(', ')}, updated_at = NOW()
         WHERE id = $${values.length}
         RETURNING *`,
        values,
      );

      return mapUserFromDb(result.rows[0]);
    } catch (error) {
      if (error.code === '23505') {
        throw conflict('Email is already registered');
      }
      throw error;
    }
  }

  async delete(id) {
    const result = await this.pool.query(
      'DELETE FROM users WHERE id = $1 RETURNING id',
      [id],
    );
    return result.rowCount > 0;
  }
}
