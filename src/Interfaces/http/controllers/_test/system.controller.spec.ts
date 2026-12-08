import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { DataSource } from 'typeorm';
import { SystemController } from '../system.controller';
import { AbstractNineRouterService } from 'src/Aplications/service/ninerouter';

describe('SystemController', () => {
  const mockNineRouter = {
    listModels: jest.fn(),
    streamChat: jest.fn(),
    completeChat: jest.fn(),
  };
  const mockDataSource = {
    query: jest.fn(),
  };
  const mockConfigService = {
    get: jest.fn(),
  };

  let controller: SystemController;
  let nineRouter: typeof mockNineRouter;
  let dataSource: typeof mockDataSource;

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [SystemController],
      providers: [
        {
          provide: AbstractNineRouterService,
          useValue: mockNineRouter,
        },
        {
          provide: DataSource,
          useValue: mockDataSource,
        },
        {
          provide: ConfigService,
          useValue: mockConfigService,
        },
      ],
    }).compile();

    controller = module.get<SystemController>(SystemController);
    nineRouter = module.get(AbstractNineRouterService);
    dataSource = module.get(DataSource);
  });

  describe('GET /health', () => {
    it('should report ok when the database answers', async () => {
      // Arrange
      dataSource.query.mockResolvedValue([{ '?column?': 1 }]);
      mockConfigService.get.mockReturnValue('gcli/grok-4.7');

      // Action
      const result = await controller.checkHealth();

      // Assert
      expect(result.status).toEqual('ok');
      expect(result.database).toEqual('up');
      expect(result.model).toEqual('gcli/grok-4.7');
      expect(dataSource.query).toHaveBeenCalledWith('SELECT 1');
      expect(typeof result.timestamp).toBe('string');
      expect(typeof result.uptime).toBe('number');
    });

    it('should report degraded when the database is unreachable', async () => {
      // Arrange
      dataSource.query.mockRejectedValue(new Error('connection refused'));
      mockConfigService.get.mockReturnValue('gcli/grok-4.7');

      // Action
      const result = await controller.checkHealth();

      // Assert
      expect(result.status).toEqual('degraded');
      expect(result.database).toEqual('down');
    });
  });

  describe('GET /models', () => {
    it('should return the model list envelope', async () => {
      // Arrange
      const data = [{ id: 'gcli/grok-4.7', object: 'model' }];
      nineRouter.listModels.mockResolvedValue(data);

      // Action
      const result = await controller.listModels();

      // Assert
      expect(result).toStrictEqual({ message: 'Daftar model 9Router', data });
    });

    it('should propagate an upstream error from 9Router', async () => {
      // Arrange
      nineRouter.listModels.mockRejectedValue(new Error('9Router unreachable'));

      // Action & Assert
      await expect(controller.listModels()).rejects.toThrow(
        '9Router unreachable',
      );
    });
  });
});
