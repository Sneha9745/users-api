# API Architecture: REST, GraphQL, and gRPC

## Architecture Note

This project uses REST, GraphQL, and gRPC for different API communication needs. REST remains the main public HTTP API for user registration, login, token refresh, logout, and user management. OpenAPI documents the REST endpoints and Swagger UI provides an interactive interface for developers and testers.

GraphQL is available through the /graphql endpoint. It provides authenticated user and users queries and reuses the existing UsersQueryService instead of duplicating business logic. The gRPC sidecar provides the GetUser method through the UsersService and also reuses UsersQueryService. This keeps the data access and business logic consistent across the API styles.

## Short Answers

### 1. Why does OpenAPI help frontend and QA even if they never read Express code?

OpenAPI provides a clear description of API endpoints, request parameters, authentication, and response formats. Frontend developers can understand how to communicate with the backend without reading its internal Express code. QA testers can use the specification to test endpoints and validate expected responses. It also helps teams work independently and reduces misunderstandings.

### 2. Name one GraphQL risk and how you would limit it.

One GraphQL risk is expensive nested queries that can request too much data and overload the server. This can be limited by setting query depth and complexity limits. Authentication and authorization should also be checked for protected data. Rate limiting can provide additional protection against excessive requests.

### 3. Why is gRPC a poor default for a public browser app, but a good default between two backend services?

gRPC is not usually the best default for public browser applications because browsers do not directly support the full gRPC protocol in the same way backend clients do. It may require gRPC-Web and an additional proxy. Between backend services, gRPC is useful because it uses efficient Protocol Buffers and supports strongly typed service contracts. It also provides fast communication and streaming support between services.
