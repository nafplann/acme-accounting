import { Test, TestingModule } from '@nestjs/testing';
import { HealthcheckController } from './healthcheck.controller';
import { User } from '../../db/models/User';

// Mock the User model
jest.mock('../../db/models/User', () => ({
  User: {
    findAll: jest.fn(),
  },
}));

const MockUser = User as jest.Mocked<typeof User>;

describe('HealthcheckController', () => {
  let controller: HealthcheckController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [HealthcheckController],
    }).compile();

    controller = module.get<HealthcheckController>(HealthcheckController);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('GET /api/v1/healthcheck', () => {
    it('should return OK: true when database connection is successful', async () => {
      // Arrange
      MockUser.findAll.mockResolvedValue([]);

      // Act
      const result = await controller.ping();

      // Assert
      expect(result).toEqual({ OK: true });
      expect(MockUser.findAll).toHaveBeenCalledTimes(1);
      expect(MockUser.findAll).toHaveBeenCalledWith();
    });

    it('should return OK: true even when users exist in database', async () => {
      // Arrange
      const mockUsers = [
        { id: 1, name: 'Test User 1', role: 'accountant' },
        { id: 2, name: 'Test User 2', role: 'director' },
      ];
      MockUser.findAll.mockResolvedValue(mockUsers as any);

      // Act
      const result = await controller.ping();

      // Assert
      expect(result).toEqual({ OK: true });
      expect(MockUser.findAll).toHaveBeenCalledTimes(1);
    });

    it('should propagate database errors', async () => {
      // Arrange
      MockUser.findAll.mockRejectedValue(
        new Error('Database connection failed'),
      );

      // Act & Assert
      await expect(controller.ping()).rejects.toThrow(
        'Database connection failed',
      );
      expect(MockUser.findAll).toHaveBeenCalledTimes(1);
    });

    it('should handle database timeout errors', async () => {
      // Arrange
      MockUser.findAll.mockRejectedValue(new Error('Connection timeout'));

      // Act & Assert
      await expect(controller.ping()).rejects.toThrow('Connection timeout');
    });

    it('should handle authentication errors', async () => {
      // Arrange
      MockUser.findAll.mockRejectedValue(new Error('Authentication failed'));

      // Act & Assert
      await expect(controller.ping()).rejects.toThrow('Authentication failed');
    });

    it('should handle network errors', async () => {
      // Arrange
      MockUser.findAll.mockRejectedValue(new Error('Network unreachable'));

      // Act & Assert
      await expect(controller.ping()).rejects.toThrow('Network unreachable');
    });

    it('should call User.findAll exactly once per request', async () => {
      // Arrange
      MockUser.findAll.mockResolvedValue([]);

      // Act
      await controller.ping();
      await controller.ping();
      await controller.ping();

      // Assert
      expect(MockUser.findAll).toHaveBeenCalledTimes(3);
    });
  });

  describe('healthcheck purpose', () => {
    it('should verify database connectivity through User model', async () => {
      // Arrange
      MockUser.findAll.mockResolvedValue([]);

      // Act
      await controller.ping();

      // Assert
      expect(MockUser.findAll).toHaveBeenCalled();
      // The healthcheck serves its purpose by attempting a database operation
      // If this succeeds, it means the database connection is working
    });

    it('should be suitable for load balancer health checks', async () => {
      // Arrange
      MockUser.findAll.mockResolvedValue([]);

      // Act
      const result = await controller.ping();

      // Assert
      expect(result).toEqual({ OK: true });
      // A simple, fast response that load balancers can use
      expect(typeof result.OK).toBe('boolean');
    });

    it('should be suitable for monitoring systems', async () => {
      // Arrange
      MockUser.findAll.mockResolvedValue([]);

      const startTime = Date.now();

      // Act
      const result = await controller.ping();

      const endTime = Date.now();
      const responseTime = endTime - startTime;

      // Assert
      expect(result).toEqual({ OK: true });
      // Should be reasonably fast for monitoring
      expect(responseTime).toBeLessThan(1000); // Less than 1 second
    });
  });

  describe('response format', () => {
    it('should always return an object with OK property', async () => {
      // Arrange
      MockUser.findAll.mockResolvedValue([]);

      // Act
      const result = await controller.ping();

      // Assert
      expect(typeof result).toBe('object');
      expect(result).toHaveProperty('OK');
      expect(typeof result.OK).toBe('boolean');
      expect(result.OK).toBe(true);
    });

    it('should return a consistent response format', async () => {
      // Arrange
      MockUser.findAll.mockResolvedValue([]);

      // Act
      const result1 = await controller.ping();
      const result2 = await controller.ping();

      // Assert
      expect(result1).toEqual(result2);
      expect(result1).toEqual({ OK: true });
    });

    it('should not return additional properties beyond OK', async () => {
      // Arrange
      MockUser.findAll.mockResolvedValue([]);

      // Act
      const result = await controller.ping();

      // Assert
      const keys = Object.keys(result);
      expect(keys).toHaveLength(1);
      expect(keys[0]).toBe('OK');
    });
  });
});
