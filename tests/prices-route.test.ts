import { afterEach, describe, expect, it, vi } from 'vitest';
import Fastify from 'fastify';
import { serializerCompiler, validatorCompiler, type ZodTypeProvider } from 'fastify-type-provider-zod';
import pricesRoute from '../src/routes/prices/prices.route';

type SkinportMock = { getMinPrices: ReturnType<typeof vi.fn> };
type Scope = { resolve: (token: string) => unknown };

const buildTestServer = (skinportService: SkinportMock) => {
  const fastify = Fastify().withTypeProvider<ZodTypeProvider>();

  fastify.setValidatorCompiler(validatorCompiler);
  fastify.setSerializerCompiler(serializerCompiler);

  fastify.decorateRequest('diScope', null as unknown as Scope);

  fastify.addHook('onRequest', (request, _reply, done) => {
    request.diScope = {
      resolve: (token: string) => {
        if (token === 'skinportService') {
          return skinportService;
        }
        throw new Error(`Unknown dependency ${token}`);
      }
    } as Scope;
    done();
  });

  fastify.register(pricesRoute, { prefix: '/api' });
  return fastify;
};

describe('prices route refresh flag', () => {
  const servers: Array<ReturnType<typeof buildTestServer>> = [];

  afterEach(async () => {
    while (servers.length) {
      await servers.pop()?.close();
    }
  });

  it('treats refresh=true as boolean true', async () => {
    const skinportService = { getMinPrices: vi.fn().mockResolvedValue([]) };
    const app = buildTestServer(skinportService);
    servers.push(app);
    await app.ready();

    const response = await app.inject({ method: 'GET', url: '/api/prices?refresh=true' });

    expect(response.statusCode).toBe(200);
    expect(skinportService.getMinPrices).toHaveBeenCalledWith(true);
  });

  it('treats refresh=false as boolean false', async () => {
    const skinportService = { getMinPrices: vi.fn().mockResolvedValue([]) };
    const app = buildTestServer(skinportService);
    servers.push(app);
    await app.ready();

    const response = await app.inject({ method: 'GET', url: '/api/prices?refresh=false' });

    expect(response.statusCode).toBe(200);
    expect(skinportService.getMinPrices).toHaveBeenCalledWith(false);
  });
});
