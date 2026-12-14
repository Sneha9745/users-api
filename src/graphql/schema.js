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

  input AddressInput {
    street: String!
    city: String!
    postalCode: String
    country: String!
  }

  input UpdateUserInput {
    firstName: String
    lastName: String
    email: String
    phone: String
    dateOfBirth: String
    address: AddressInput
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

  type Mutation {
    updateUser(id: ID!, input: UpdateUserInput!): User!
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

    updateUser: async ({ id, input }) => {
      if (!can(user, 'users:update', { id })) {
        throw new Error('Forbidden');
      }

      if (!input || Object.keys(input).length === 0) {
        throw new Error('Provide at least one field to update');
      }

      return container.usersCommandService.update(id, input);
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
