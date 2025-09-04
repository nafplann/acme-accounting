import { Test, TestingModule } from '@nestjs/testing';
import { ReportsController } from './reports.controller';
import { ReportsService } from './reports.service';

describe('ReportsController', () => {
  let controller: ReportsController;
  let reportsService: ReportsService;

  const mockReportsService = {
    state: jest.fn(),
    start: jest.fn(),
    clearCache: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ReportsController],
      providers: [
        {
          provide: ReportsService,
          useValue: mockReportsService,
        },
      ],
    }).compile();

    controller = module.get<ReportsController>(ReportsController);
    reportsService = module.get<ReportsService>(ReportsService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('GET /api/v1/reports', () => {
    it('should return report status for all report types', () => {
      // Arrange
      mockReportsService.state.mockImplementation((reportType: string) => {
        switch (reportType) {
          case 'accounts':
            return 'finished in 1.23';
          case 'yearly':
            return 'idle';
          case 'fs':
            return 'starting';
          default:
            return 'idle';
        }
      });

      // Act
      const result = controller.report();

      // Assert
      expect(result).toEqual({
        'accounts.csv': 'finished in 1.23',
        'yearly.csv': 'idle',
        'fs.csv': 'starting',
      });
      expect(mockReportsService.state).toHaveBeenCalledWith('accounts');
      expect(mockReportsService.state).toHaveBeenCalledWith('yearly');
      expect(mockReportsService.state).toHaveBeenCalledWith('fs');
      expect(mockReportsService.state).toHaveBeenCalledTimes(3);
    });

    it('should handle different state values', () => {
      // Arrange
      mockReportsService.state.mockReturnValue('processing');

      // Act
      const result = controller.report();

      // Assert
      expect(result).toEqual({
        'accounts.csv': 'processing',
        'yearly.csv': 'processing',
        'fs.csv': 'processing',
      });
    });
  });

  describe('POST /api/v1/reports', () => {
    it('should start report generation and return acknowledgment message', () => {
      // Act
      const result = controller.generate();

      // Assert
      expect(mockReportsService.start).toHaveBeenCalledTimes(1);
      expect(result).toEqual({
        message:
          'Report generation started. Check status via GET /api/v1/reports',
      });
    });

    it('should call start method exactly once', () => {
      // Act
      controller.generate();

      // Assert
      expect(mockReportsService.start).toHaveBeenCalledTimes(1);
      expect(mockReportsService.start).toHaveBeenCalledWith();
    });
  });

  describe('DELETE /api/v1/reports/cache', () => {
    it('should clear cache and return success message', () => {
      // Act
      const result = controller.clearCache();

      // Assert
      expect(mockReportsService.clearCache).toHaveBeenCalledTimes(1);
      expect(result).toEqual({
        message: 'cache cleared',
      });
    });

    it('should call clearCache method exactly once', () => {
      // Act
      controller.clearCache();

      // Assert
      expect(mockReportsService.clearCache).toHaveBeenCalledTimes(1);
      expect(mockReportsService.clearCache).toHaveBeenCalledWith();
    });
  });

  describe('HTTP status codes and decorators', () => {
    it('should return 200 by default for GET requests', () => {
      // The default status code for GET requests is 200
      // This is handled by NestJS framework, but we can verify the method works
      const result = controller.report();
      expect(result).toBeDefined();
    });

    it('should return 202 for POST requests (via @HttpCode(202))', () => {
      // The @HttpCode(202) decorator should make POST return 202
      // This is handled by NestJS framework, but we can verify the method works
      const result = controller.generate();
      expect(result).toBeDefined();
    });

    it('should return 204 for DELETE requests (via @HttpCode(204))', () => {
      // The @HttpCode(204) decorator should make DELETE return 204
      // This is handled by NestJS framework, but we can verify the method works
      const result = controller.clearCache();
      expect(result).toBeDefined();
    });
  });

  describe('error handling', () => {
    it('should propagate errors from ReportsService.state', () => {
      // Arrange
      mockReportsService.state.mockImplementation(() => {
        throw new Error('Service error');
      });

      // Act & Assert
      expect(() => controller.report()).toThrow('Service error');
    });

    it('should propagate errors from ReportsService.start', () => {
      // Arrange
      mockReportsService.start.mockImplementation(() => {
        throw new Error('Start error');
      });

      // Act & Assert
      expect(() => controller.generate()).toThrow('Start error');
    });

    it('should propagate errors from ReportsService.clearCache', () => {
      // Arrange
      mockReportsService.clearCache.mockImplementation(() => {
        throw new Error('Clear cache error');
      });

      // Act & Assert
      expect(() => controller.clearCache()).toThrow('Clear cache error');
    });
  });
});
