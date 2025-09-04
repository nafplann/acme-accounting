import { Test, TestingModule } from '@nestjs/testing';
import { ReportsService } from './reports.service';
import * as fs from 'fs/promises';

// Mock fs module
jest.mock('fs/promises');
const mockFs = fs as jest.Mocked<typeof fs>;

// Mock performance
jest.mock('perf_hooks', () => ({
  performance: {
    now: jest.fn(() => Date.now()),
  },
}));

describe('ReportsService', () => {
  let service: ReportsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [ReportsService],
    }).compile();

    service = module.get<ReportsService>(ReportsService);

    // Clear mocks
    jest.clearAllMocks();

    // Reset service cache
    service.clearCache();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('state', () => {
    it('should return idle state by default', () => {
      expect(service.state('accounts' as const)).toBe('idle');
      expect(service.state('yearly' as const)).toBe('idle');
      expect(service.state('fs' as const)).toBe('idle');
    });
  });

  describe('clearCache', () => {
    it('should clear cached data and timestamp', () => {
      // Invoke clearCache
      service.clearCache();

      // Verify cache is cleared (we can't directly test private properties, but we can test behavior)
      expect(service.state('accounts' as const)).toBe('idle');
    });
  });

  describe('accounts', () => {
    beforeEach(() => {
      // Mock file operations
      mockFs.readdir.mockResolvedValue([
        '2023-01.csv',
        '2023-02.csv',
        'other.txt',
      ] as any);
      mockFs.readFile.mockImplementation((filePath: string) => {
        if (filePath.includes('2023-01.csv')) {
          return Promise.resolve(
            '2023-01-01,Cash,Opening Balance,1000,0\n2023-01-15,Revenue,Sales,0,500',
          );
        }
        if (filePath.includes('2023-02.csv')) {
          return Promise.resolve(
            '2023-02-01,Cash,Deposit,200,0\n2023-02-15,Expenses,Rent,0,300',
          );
        }
        return Promise.resolve('');
      });
      mockFs.writeFile.mockResolvedValue(undefined);
    });

    it('should generate accounts report correctly', async () => {
      await service.accounts();

      expect(mockFs.readdir).toHaveBeenCalledWith('tmp');
      expect(mockFs.writeFile).toHaveBeenCalledWith(
        'out/accounts.csv',
        expect.stringContaining('Account,Balance'),
      );
      expect(mockFs.writeFile).toHaveBeenCalledWith(
        'out/accounts.csv',
        expect.stringContaining('Cash,1200.00'),
      );
      expect(mockFs.writeFile).toHaveBeenCalledWith(
        'out/accounts.csv',
        expect.stringContaining('Revenue,-500.00'),
      );
      expect(mockFs.writeFile).toHaveBeenCalledWith(
        'out/accounts.csv',
        expect.stringContaining('Expenses,-300.00'),
      );
    });

    it('should update state during processing', async () => {
      await service.accounts();

      const finalState = service.state('accounts' as const);
      expect(finalState).toMatch(/finished in \d+\.\d+/);
    });
  });

  describe('yearly', () => {
    beforeEach(() => {
      mockFs.readdir.mockResolvedValue(['2023-01.csv', '2024-01.csv'] as any);
      mockFs.readFile.mockImplementation((filePath: string) => {
        if (filePath.includes('2023-01.csv')) {
          return Promise.resolve(
            '2023-01-01,Cash,Opening Balance,1000,0\n2023-01-15,Revenue,Sales,0,500',
          );
        }
        if (filePath.includes('2024-01.csv')) {
          return Promise.resolve(
            '2024-01-01,Cash,New Year Bonus,300,0\n2024-01-20,Cash,Withdrawal,0,100',
          );
        }
        return Promise.resolve('');
      });
      mockFs.writeFile.mockResolvedValue(undefined);
    });

    it('should generate yearly Cash report correctly', async () => {
      await service.yearly();

      expect(mockFs.writeFile).toHaveBeenCalledWith(
        'out/yearly.csv',
        expect.stringContaining('Financial Year,Cash Balance'),
      );
      expect(mockFs.writeFile).toHaveBeenCalledWith(
        'out/yearly.csv',
        expect.stringContaining('2023,1000.00'),
      );
      expect(mockFs.writeFile).toHaveBeenCalledWith(
        'out/yearly.csv',
        expect.stringContaining('2024,200.00'),
      );
    });

    it('should filter only Cash accounts', async () => {
      mockFs.readFile.mockResolvedValue(
        '2023-01-01,Revenue,Sales,0,500\n2023-01-01,Cash,Opening,1000,0',
      );

      await service.yearly();

      const writeCall = mockFs.writeFile.mock.calls.find(
        (call) => call[0] === 'out/yearly.csv',
      );
      expect(writeCall![1]).not.toContain('Revenue');
      expect(writeCall![1]).toContain('Cash');
    });

    it('should update state during processing', async () => {
      await service.yearly();

      const finalState = service.state('yearly' as const);
      expect(finalState).toMatch(/finished in \d+\.\d+/);
    });
  });

  describe('fs', () => {
    beforeEach(() => {
      mockFs.readdir.mockResolvedValue(['2023-01.csv'] as any);
      mockFs.readFile.mockResolvedValue(
        '2023-01-01,Cash,Opening,1000,0\n' +
          '2023-01-02,Sales Revenue,Sales,0,5000\n' +
          '2023-01-03,Cost of Goods Sold,COGS,3000,0\n' +
          '2023-01-04,Salaries Expense,Payroll,2000,0',
      );
      mockFs.writeFile.mockResolvedValue(undefined);
    });

    it('should generate financial statement correctly', async () => {
      await service.fs();

      expect(mockFs.writeFile).toHaveBeenCalledWith(
        'out/fs.csv',
        expect.stringContaining('Basic Financial Statement'),
      );
      expect(mockFs.writeFile).toHaveBeenCalledWith(
        'out/fs.csv',
        expect.stringContaining('Income Statement'),
      );
      expect(mockFs.writeFile).toHaveBeenCalledWith(
        'out/fs.csv',
        expect.stringContaining('Balance Sheet'),
      );
      expect(mockFs.writeFile).toHaveBeenCalledWith(
        'out/fs.csv',
        expect.stringContaining('Assets = Liabilities + Equity'),
      );
    });

    it('should calculate Net Income correctly', async () => {
      await service.fs();

      const writeCall = mockFs.writeFile.mock.calls.find(
        (call) => call[0] === 'out/fs.csv',
      );
      const content = writeCall![1] as string;

      // Sales Revenue: -5000 (credit), Cost of Goods Sold: 3000 (debit), Salaries Expense: 2000 (debit)
      // Net Income = Revenue - Expenses = -5000 - (3000 + 2000) = -10000
      expect(content).toContain('Net Income,-10000.00');
    });

    it('should update state during processing', async () => {
      await service.fs();

      const finalState = service.state('fs' as const);
      expect(finalState).toMatch(/finished in \d+\.\d+/);
    });
  });

  describe('caching behavior', () => {
    beforeEach(() => {
      mockFs.readdir.mockResolvedValue(['test.csv'] as any);
      mockFs.readFile.mockResolvedValue('2023-01-01,Cash,Test,100,0');
      mockFs.writeFile.mockResolvedValue(undefined);
    });

    it('should cache data for subsequent calls within 10 minutes', async () => {
      // First call should read files
      await service.accounts();
      expect(mockFs.readdir).toHaveBeenCalledTimes(1);
      expect(mockFs.readFile).toHaveBeenCalledTimes(1);

      // Reset mocks to track subsequent calls
      jest.clearAllMocks();
      mockFs.writeFile.mockResolvedValue(undefined);

      // Second call within cache period should not read files again
      await service.accounts();
      expect(mockFs.readdir).not.toHaveBeenCalled();
      expect(mockFs.readFile).not.toHaveBeenCalled();
      expect(mockFs.writeFile).toHaveBeenCalledTimes(1); // But should still write
    });

    it('should reload data after cache expiry', async () => {
      // Mock Date.now to simulate time passage
      const originalNow = Date.now;
      let mockTime = 1000000;

      jest.spyOn(Date, 'now').mockImplementation(() => mockTime);

      try {
        // First call
        await service.accounts();
        expect(mockFs.readdir).toHaveBeenCalledTimes(1);

        // Reset mocks
        jest.clearAllMocks();
        mockFs.writeFile.mockResolvedValue(undefined);
        mockFs.readdir.mockResolvedValue(['test.csv'] as any);
        mockFs.readFile.mockResolvedValue('2023-01-01,Cash,Test,100,0');

        // Advance time beyond cache expiry (10 minutes)
        mockTime += 11 * 60 * 1000; // 11 minutes

        // Second call should read files again
        await service.accounts();
        expect(mockFs.readdir).toHaveBeenCalledTimes(1);
        expect(mockFs.readFile).toHaveBeenCalledTimes(1);
      } finally {
        Date.now = originalNow;
      }
    });
  });

  describe('start', () => {
    beforeEach(() => {
      // Mock all file operations
      mockFs.readdir.mockResolvedValue(['test.csv'] as any);
      mockFs.readFile.mockResolvedValue('2023-01-01,Cash,Test,100,0');
      mockFs.writeFile.mockResolvedValue(undefined);
    });

    it('should execute all report generation methods', async () => {
      // Spy on the methods
      const accountsSpy = jest.spyOn(service, 'accounts');
      const yearlySpy = jest.spyOn(service, 'yearly');
      const fsSpy = jest.spyOn(service, 'fs');

      service.start();

      // Wait for async operations to complete
      await new Promise((resolve) => setTimeout(resolve, 100));

      expect(accountsSpy).toHaveBeenCalled();
      expect(yearlySpy).toHaveBeenCalled();
      expect(fsSpy).toHaveBeenCalled();
    });
  });

  describe('error handling', () => {
    it('should handle file read errors gracefully', async () => {
      mockFs.readdir.mockRejectedValue(new Error('Directory not found'));

      await expect(service.accounts()).rejects.toThrow('Directory not found');
    });

    it('should handle file write errors gracefully', async () => {
      mockFs.readdir.mockResolvedValue(['test.csv'] as any);
      mockFs.readFile.mockResolvedValue('2023-01-01,Cash,Test,100,0');
      mockFs.writeFile.mockRejectedValue(new Error('Write permission denied'));

      await expect(service.accounts()).rejects.toThrow(
        'Write permission denied',
      );
    });
  });
});
