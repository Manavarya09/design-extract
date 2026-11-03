// The OpenAPI description of /api/v1, served as JSON and read by /docs/api.

const err = { description: 'Error', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } };
const auth = [{ bearer: [] }];
const idParam = { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } };

export function openApiSpec(serverUrl = 'https://api.designlang.app') {
  return {
    openapi: '3.0.3',
    info: {
      title: 'designlang API',
      version: '1.0.0',
      description: 'Read a page\'s design system and fetch what is in your projects. Keys are made in Settings, on the Pro plan and above. Each call to /extract spends one credit, returned if the read fails.',
    },
    servers: [{ url: serverUrl }],
    security: auth,
    paths: {
      '/api/v1/extract': {
        post: {
          operationId: 'extract', summary: 'Read one page',
          requestBody: { required: true, content: { 'application/json': { schema: {
            type: 'object', required: ['url'],
            properties: { url: { type: 'string', format: 'uri' }, project_id: { type: 'string', format: 'uuid', description: 'Also save the result into this project. The page must be on the project\'s site.' } },
          } } } },
          responses: {
            200: { description: 'The snapshot', content: { 'application/json': { schema: { type: 'object', properties: { url: { type: 'string' }, snapshot: { type: 'object' }, saved: { type: 'object', nullable: true }, authenticated: { type: 'boolean' } } } } } },
            400: err, 401: err, 402: err, 403: err, 404: err, 429: err, 502: err,
          },
        },
      },
      '/api/v1/projects': {
        get: { operationId: 'listProjects', summary: 'List your projects', responses: { 200: { description: 'Projects', content: { 'application/json': { schema: { type: 'object', properties: { projects: { type: 'array', items: { type: 'object' } } } } } } }, 401: err, 429: err } },
      },
      '/api/v1/projects/{id}/snapshots': {
        get: { operationId: 'listSnapshots', summary: 'List a project\'s snapshots', parameters: [idParam], responses: { 200: { description: 'Snapshots, newest first' }, 401: err, 404: err, 429: err } },
      },
      '/api/v1/snapshots/{id}': {
        get: { operationId: 'getSnapshot', summary: 'One snapshot with its data', parameters: [idParam], responses: { 200: { description: 'The snapshot' }, 401: err, 404: err, 429: err } },
      },
    },
    components: {
      securitySchemes: { bearer: { type: 'http', scheme: 'bearer', description: 'A key that starts with dla_. X-API-Key also works.' } },
      schemas: { Error: { type: 'object', properties: { error: { type: 'string' }, code: { type: 'string' } } } },
    },
  };
}
