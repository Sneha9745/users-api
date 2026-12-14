import { buildSchema, graphql } from 'graphql';
import { can } from '../auth/policies.js';

const schema = buildSchema(`
  type User {
    id: ID!
    firstName: String!
    lastName: String!
    email: String!
    phone: String
    dateOfBirth: String
    address: String
    role: String!
    githubId: String
    createdAt: String!
    updatedAt: String!
  }

  type PageMeta {
    page: Int!
    limit: Int!
    total: Int!
    totalPages: Int!
  }

  type UsersPage {
    data: [User!]!
    meta: PageMeta!
  }

  type Query {
    user(id: ID!): User
    users(
      page: Int
      limit: Int
      q: String
      role: String
      sort: String
    ): UsersPage!
  }
`);

export async function executeGraphQL({
  source,
  variables,
  operationName,
  user,
  container,
}) {
  const rootValue = {
    user: async ({ id }) => {
      if (!can(user, 'users:read', { id })) {
        throw new Error('Forbidden');
      }

      return container.usersQueryService.getById(id);
    },

    users: async (args) => {
      if (user.role !== 'admin') {
        throw new Error('Forbidden: admin role required');
      }

      return container.usersQueryService.list(args);
    },
  };

  return graphql({
    schema,
    source,
    rootValue,
    contextValue: { user, container },
    variableValues: variables,
    operationName,
  });
}
