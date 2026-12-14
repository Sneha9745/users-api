import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { bearer, buildTestApp, registerAs, SITA } from '../helpers.js';

describe('GraphQL API (integration)', () => {
  let app;
  let container;

  beforeEach(async () => {
    ({ app, container } = await buildTestApp());
  });

  it('returns 401 when querying without an access token', async () => {
    const res = await request(app)
      .post('/graphql')
      .send({ query: '{ users { data { id } } }' });

    expect(res.status).toBe(401);
  });

  it('returns the same user data as the REST API', async () => {
    const { user, token } = await registerAs(app, SITA);

    const query = `
      query GetUser($id: ID!) {
        user(id: $id) {
          id
          firstName
          lastName
          email
          role
        }
      }
    `;

    const graphqlRes = await request(app)
      .post('/graphql')
      .set(bearer(token))
      .send({ query, variables: { id: user.id } });

    const restRes = await request(app)
      .get(`/api/v1/users/${user.id}`)
      .set(bearer(token));

    expect(graphqlRes.status).toBe(200);
    expect(graphqlRes.body.errors).toBeUndefined();
    expect(graphqlRes.body.data.user).toEqual({
      id: restRes.body.data.id,
      firstName: restRes.body.data.firstName,
      lastName: restRes.body.data.lastName,
      email: restRes.body.data.email,
      role: restRes.body.data.role,
    });
  });

  it('updates a user through GraphQL and invalidates the REST cache', async () => {
    const { user, token } = await registerAs(app, SITA);

    const restUrl = `/api/v1/users/${user.id}`;
    const headers = bearer(token);

    const firstRead = await request(app).get(restUrl).set(headers);
    expect(firstRead.headers['x-cache']).toBe('MISS');

    const secondRead = await request(app).get(restUrl).set(headers);
    expect(secondRead.headers['x-cache']).toBe('HIT');

    const mutation = `
      mutation UpdateUser($id: ID!, $input: UpdateUserInput!) {
        updateUser(id: $id, input: $input) {
          id
          firstName
          email
        }
      }
    `;

    const graphqlRes = await request(app)
      .post('/graphql')
      .set(headers)
      .send({
        query: mutation,
        variables: {
          id: user.id,
          input: { firstName: 'SitaUpdated' },
        },
      });

    expect(graphqlRes.status).toBe(200);
    expect(graphqlRes.body.errors).toBeUndefined();
    expect(graphqlRes.body.data.updateUser.firstName).toBe('SitaUpdated');

    const afterUpdate = await request(app).get(restUrl).set(headers);

    expect(afterUpdate.headers['x-cache']).toBe('MISS');
    expect(afterUpdate.body.data.firstName).toBe('SitaUpdated');

    const events = await container.eventStore.listForAggregate(user.id);
    expect(events.some((event) => event.type === 'UserUpdated')).toBe(true);
  });
});
