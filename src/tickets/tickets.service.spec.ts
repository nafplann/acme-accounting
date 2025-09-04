import { Test, TestingModule } from '@nestjs/testing';
import { ConflictException } from '@nestjs/common';
import { TicketsService } from './tickets.service';
import { ITicketRepository } from './interfaces/ticket-repository.interface';
import { IUserRepository } from './interfaces/user-repository.interface';
import { ICompanyRepository } from './interfaces/company-repository.interface';
import {
  TicketCategory,
  TicketStatus,
  TicketType,
} from '../../db/models/Ticket';
import { UserRole } from '../../db/models/User';
import { CreateTicketDto } from './dto/create-ticket.dto';

describe('TicketsService', () => {
  let service: TicketsService;
  let ticketRepository: jest.Mocked<ITicketRepository>;
  let userRepository: jest.Mocked<IUserRepository>;
  let companyRepository: jest.Mocked<ICompanyRepository>;

  const mockTicketRepository = {
    findAll: jest.fn(),
    findById: jest.fn(),
    findByCompanyAndType: jest.fn(),
    resolveAllActiveTicketsForCompany: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  };

  const mockUserRepository = {
    findAll: jest.fn(),
    findById: jest.fn(),
    findByCompanyAndRole: jest.fn(),
  };

  const mockCompanyRepository = {
    findAll: jest.fn(),
    findById: jest.fn(),
    findByIdWithTickets: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TicketsService,
        {
          provide: 'TICKET_REPOSITORY',
          useValue: mockTicketRepository,
        },
        {
          provide: 'USER_REPOSITORY',
          useValue: mockUserRepository,
        },
        {
          provide: 'COMPANY_REPOSITORY',
          useValue: mockCompanyRepository,
        },
      ],
    }).compile();

    service = module.get<TicketsService>(TicketsService);
    ticketRepository = module.get('TICKET_REPOSITORY');
    userRepository = module.get('USER_REPOSITORY');
    companyRepository = module.get('COMPANY_REPOSITORY');
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findAll', () => {
    it('should return all tickets with associations', async () => {
      // Arrange
      const mockTickets = [
        {
          id: 1,
          type: TicketType.managementReport,
          companyId: 1,
          assigneeId: 1,
          status: TicketStatus.open,
          category: TicketCategory.accounting,
        },
      ];
      ticketRepository.findAll.mockResolvedValue(mockTickets as any);

      // Act
      const result = await service.findAll();

      // Assert
      expect(result).toEqual(mockTickets);
      expect(ticketRepository.findAll).toHaveBeenCalledWith(true);
      expect(ticketRepository.findAll).toHaveBeenCalledTimes(1);
    });

    it('should handle empty results', async () => {
      // Arrange
      ticketRepository.findAll.mockResolvedValue([]);

      // Act
      const result = await service.findAll();

      // Assert
      expect(result).toEqual([]);
      expect(ticketRepository.findAll).toHaveBeenCalledWith(true);
    });

    it('should propagate repository errors', async () => {
      // Arrange
      ticketRepository.findAll.mockRejectedValue(new Error('Database error'));

      // Act & Assert
      await expect(service.findAll()).rejects.toThrow('Database error');
    });
  });

  describe('create', () => {
    const mockUser = {
      id: 1,
      name: 'Test User',
      role: UserRole.accountant,
      companyId: 1,
    };

    const mockTicket = {
      id: 1,
      companyId: 1,
      assigneeId: 1,
      category: TicketCategory.accounting,
      type: TicketType.managementReport,
      status: TicketStatus.open,
    };

    describe('managementReport tickets', () => {
      it('should create managementReport ticket with accountant assignee', async () => {
        // Arrange
        const createDto: CreateTicketDto = {
          companyId: 1,
          type: TicketType.managementReport,
        };

        userRepository.findByCompanyAndRole.mockResolvedValue([
          mockUser as any,
        ]);
        ticketRepository.create.mockResolvedValue(mockTicket as any);

        // Act
        const result = await service.create(createDto);

        // Assert
        expect(result).toEqual({
          id: mockTicket.id,
          type: mockTicket.type,
          assigneeId: mockTicket.assigneeId,
          status: mockTicket.status,
          category: mockTicket.category,
          companyId: mockTicket.companyId,
        });
        expect(userRepository.findByCompanyAndRole).toHaveBeenCalledWith(
          1,
          UserRole.accountant,
        );
        expect(ticketRepository.create).toHaveBeenCalledWith({
          companyId: 1,
          assigneeId: 1,
          category: TicketCategory.accounting,
          type: TicketType.managementReport,
          status: TicketStatus.open,
        });
      });

      it('should assign the last accountant when multiple exist', async () => {
        // Arrange
        const createDto: CreateTicketDto = {
          companyId: 1,
          type: TicketType.managementReport,
        };

        const multipleUsers = [
          { ...mockUser, id: 1 },
          { ...mockUser, id: 2 },
          { ...mockUser, id: 3 },
        ];

        userRepository.findByCompanyAndRole.mockResolvedValue(
          multipleUsers as any,
        );
        ticketRepository.create.mockResolvedValue({
          ...mockTicket,
          assigneeId: 1,
        } as any);

        // Act
        const result = await service.create(createDto);

        // Assert
        expect(result.assigneeId).toBe(1); // First user in array (ordered by createdAt DESC)
        expect(ticketRepository.create).toHaveBeenCalledWith({
          companyId: 1,
          assigneeId: 1,
          category: TicketCategory.accounting,
          type: TicketType.managementReport,
          status: TicketStatus.open,
        });
      });

      it('should throw error when no accountant exists', async () => {
        // Arrange
        const createDto: CreateTicketDto = {
          companyId: 1,
          type: TicketType.managementReport,
        };

        userRepository.findByCompanyAndRole.mockResolvedValue([]);

        // Act & Assert
        await expect(service.create(createDto)).rejects.toThrow(
          new ConflictException(
            'Cannot find user with role accountant to create a ticket',
          ),
        );
        expect(userRepository.findByCompanyAndRole).toHaveBeenCalledWith(
          1,
          UserRole.accountant,
        );
        expect(ticketRepository.create).not.toHaveBeenCalled();
      });
    });

    describe('registrationAddressChange tickets', () => {
      const mockCorporateSecretary = {
        id: 2,
        name: 'Corporate Secretary',
        role: UserRole.corporateSecretary,
        companyId: 1,
      };

      it('should create registrationAddressChange ticket with corporate secretary', async () => {
        // Arrange
        const createDto: CreateTicketDto = {
          companyId: 1,
          type: TicketType.registrationAddressChange,
        };

        ticketRepository.findByCompanyAndType.mockResolvedValue([]);
        userRepository.findByCompanyAndRole.mockResolvedValue([
          mockCorporateSecretary as any,
        ]);
        ticketRepository.create.mockResolvedValue({
          ...mockTicket,
          assigneeId: 2,
          category: TicketCategory.corporate,
          type: TicketType.registrationAddressChange,
        } as any);

        // Act
        const result = await service.create(createDto);

        // Assert
        expect(result).toEqual({
          id: mockTicket.id,
          type: TicketType.registrationAddressChange,
          assigneeId: 2,
          status: TicketStatus.open,
          category: TicketCategory.corporate,
          companyId: 1,
        });
        expect(ticketRepository.findByCompanyAndType).toHaveBeenCalledWith(
          1,
          TicketType.registrationAddressChange,
        );
        expect(userRepository.findByCompanyAndRole).toHaveBeenCalledWith(
          1,
          UserRole.corporateSecretary,
        );
      });

      it('should throw error if duplicate registrationAddressChange ticket exists', async () => {
        // Arrange
        const createDto: CreateTicketDto = {
          companyId: 1,
          type: TicketType.registrationAddressChange,
        };

        ticketRepository.findByCompanyAndType.mockResolvedValue([
          mockTicket as any,
        ]);

        // Act & Assert
        await expect(service.create(createDto)).rejects.toThrow(
          new ConflictException(
            'Company already has a registrationAddressChange ticket. Cannot create duplicate ticket.',
          ),
        );
        expect(ticketRepository.findByCompanyAndType).toHaveBeenCalledWith(
          1,
          TicketType.registrationAddressChange,
        );
        expect(userRepository.findByCompanyAndRole).not.toHaveBeenCalled();
        expect(ticketRepository.create).not.toHaveBeenCalled();
      });

      it('should fallback to director if no corporate secretary exists', async () => {
        // Arrange
        const createDto: CreateTicketDto = {
          companyId: 1,
          type: TicketType.registrationAddressChange,
        };

        const mockDirector = {
          id: 3,
          name: 'Director',
          role: UserRole.director,
          companyId: 1,
        };

        ticketRepository.findByCompanyAndType.mockResolvedValue([]);
        userRepository.findByCompanyAndRole
          .mockResolvedValueOnce([]) // No corporate secretary
          .mockResolvedValueOnce([mockDirector as any]); // One director
        ticketRepository.create.mockResolvedValue({
          ...mockTicket,
          assigneeId: 3,
          category: TicketCategory.corporate,
          type: TicketType.registrationAddressChange,
        } as any);

        // Act
        const result = await service.create(createDto);

        // Assert
        expect(result.assigneeId).toBe(3);
        expect(userRepository.findByCompanyAndRole).toHaveBeenCalledWith(
          1,
          UserRole.corporateSecretary,
        );
        expect(userRepository.findByCompanyAndRole).toHaveBeenCalledWith(
          1,
          UserRole.director,
        );
      });

      it('should throw error if multiple directors exist as fallback', async () => {
        // Arrange
        const createDto: CreateTicketDto = {
          companyId: 1,
          type: TicketType.registrationAddressChange,
        };

        const multipleDirectors = [
          { id: 3, role: UserRole.director },
          { id: 4, role: UserRole.director },
        ];

        ticketRepository.findByCompanyAndType.mockResolvedValue([]);
        userRepository.findByCompanyAndRole
          .mockResolvedValueOnce([]) // No corporate secretary
          .mockResolvedValueOnce(multipleDirectors as any); // Multiple directors

        // Act & Assert
        await expect(service.create(createDto)).rejects.toThrow(
          new ConflictException(
            'Multiple users with role director. Cannot create a ticket',
          ),
        );
      });

      it('should throw error if multiple corporate secretaries exist', async () => {
        // Arrange
        const createDto: CreateTicketDto = {
          companyId: 1,
          type: TicketType.registrationAddressChange,
        };

        const multipleSecretaries = [
          { id: 2, role: UserRole.corporateSecretary },
          { id: 3, role: UserRole.corporateSecretary },
        ];

        ticketRepository.findByCompanyAndType.mockResolvedValue([]);
        userRepository.findByCompanyAndRole.mockResolvedValue(
          multipleSecretaries as any,
        );

        // Act & Assert
        await expect(service.create(createDto)).rejects.toThrow(
          new ConflictException(
            'Multiple users with role corporateSecretary. Cannot create a ticket',
          ),
        );
      });

      it('should throw error if no corporate secretary or director exists', async () => {
        // Arrange
        const createDto: CreateTicketDto = {
          companyId: 1,
          type: TicketType.registrationAddressChange,
        };

        ticketRepository.findByCompanyAndType.mockResolvedValue([]);
        userRepository.findByCompanyAndRole.mockResolvedValue([]);

        // Act & Assert
        await expect(service.create(createDto)).rejects.toThrow(
          new ConflictException(
            'Cannot find user with role corporateSecretary or director to create a ticket',
          ),
        );
      });
    });

    describe('strikeOff tickets', () => {
      const mockDirector = {
        id: 4,
        name: 'Director',
        role: UserRole.director,
        companyId: 1,
      };

      it('should create strikeOff ticket and resolve all active tickets', async () => {
        // Arrange
        const createDto: CreateTicketDto = {
          companyId: 1,
          type: TicketType.strikeOff,
        };

        userRepository.findByCompanyAndRole.mockResolvedValue([
          mockDirector as any,
        ]);
        ticketRepository.resolveAllActiveTicketsForCompany.mockResolvedValue([
          2,
          [],
        ] as any);
        ticketRepository.create.mockResolvedValue({
          ...mockTicket,
          assigneeId: 4,
          category: TicketCategory.management,
          type: TicketType.strikeOff,
        } as any);

        // Act
        const result = await service.create(createDto);

        // Assert
        expect(result).toEqual({
          id: mockTicket.id,
          type: TicketType.strikeOff,
          assigneeId: 4,
          status: TicketStatus.open,
          category: TicketCategory.management,
          companyId: 1,
        });
        expect(
          ticketRepository.resolveAllActiveTicketsForCompany,
        ).toHaveBeenCalledWith(1);
        expect(userRepository.findByCompanyAndRole).toHaveBeenCalledWith(
          1,
          UserRole.director,
        );
        expect(ticketRepository.create).toHaveBeenCalledWith({
          companyId: 1,
          assigneeId: 4,
          category: TicketCategory.management,
          type: TicketType.strikeOff,
          status: TicketStatus.open,
        });
      });

      it('should throw error if multiple directors exist', async () => {
        // Arrange
        const createDto: CreateTicketDto = {
          companyId: 1,
          type: TicketType.strikeOff,
        };

        const multipleDirectors = [
          { id: 4, role: UserRole.director },
          { id: 5, role: UserRole.director },
        ];

        userRepository.findByCompanyAndRole.mockResolvedValue(
          multipleDirectors as any,
        );

        // Act & Assert
        await expect(service.create(createDto)).rejects.toThrow(
          new ConflictException(
            'Multiple users with role director. Cannot create a ticket',
          ),
        );
        expect(
          ticketRepository.resolveAllActiveTicketsForCompany,
        ).not.toHaveBeenCalled();
      });

      it('should throw error if no director exists', async () => {
        // Arrange
        const createDto: CreateTicketDto = {
          companyId: 1,
          type: TicketType.strikeOff,
        };

        userRepository.findByCompanyAndRole.mockResolvedValue([]);

        // Act & Assert
        await expect(service.create(createDto)).rejects.toThrow(
          new ConflictException(
            'Cannot find user with role director to create a ticket',
          ),
        );
        expect(
          ticketRepository.resolveAllActiveTicketsForCompany,
        ).not.toHaveBeenCalled();
      });
    });

    describe('private methods logic', () => {
      it('should map ticket types to correct categories', async () => {
        const testCases = [
          {
            type: TicketType.managementReport,
            expectedCategory: TicketCategory.accounting,
          },
          {
            type: TicketType.registrationAddressChange,
            expectedCategory: TicketCategory.corporate,
          },
          {
            type: TicketType.strikeOff,
            expectedCategory: TicketCategory.management,
          },
        ];

        for (const testCase of testCases) {
          // Arrange
          const createDto: CreateTicketDto = {
            companyId: 1,
            type: testCase.type,
          };

          const mockUser = {
            id: 1,
            role:
              testCase.type === TicketType.managementReport
                ? UserRole.accountant
                : testCase.type === TicketType.registrationAddressChange
                  ? UserRole.corporateSecretary
                  : UserRole.director,
          };

          if (testCase.type === TicketType.registrationAddressChange) {
            ticketRepository.findByCompanyAndType.mockResolvedValue([]);
          }

          userRepository.findByCompanyAndRole.mockResolvedValue([
            mockUser as any,
          ]);
          ticketRepository.resolveAllActiveTicketsForCompany.mockResolvedValue([
            0,
            [],
          ] as any);
          ticketRepository.create.mockResolvedValue({
            id: 1,
            category: testCase.expectedCategory,
            type: testCase.type,
            assigneeId: 1,
            status: TicketStatus.open,
            companyId: 1,
          } as any);

          // Act
          const result = await service.create(createDto);

          // Assert
          expect(result.category).toBe(testCase.expectedCategory);

          // Reset mocks for next iteration
          jest.clearAllMocks();
        }
      });

      it('should map ticket types to correct user roles', async () => {
        const testCases = [
          {
            type: TicketType.managementReport,
            expectedRole: UserRole.accountant,
          },
          {
            type: TicketType.registrationAddressChange,
            expectedRole: UserRole.corporateSecretary,
          },
          { type: TicketType.strikeOff, expectedRole: UserRole.director },
        ];

        for (const testCase of testCases) {
          // Arrange
          const createDto: CreateTicketDto = {
            companyId: 1,
            type: testCase.type,
          };

          const mockUser = { id: 1, role: testCase.expectedRole };

          if (testCase.type === TicketType.registrationAddressChange) {
            ticketRepository.findByCompanyAndType.mockResolvedValue([]);
          }

          userRepository.findByCompanyAndRole.mockResolvedValue([
            mockUser as any,
          ]);
          ticketRepository.resolveAllActiveTicketsForCompany.mockResolvedValue([
            0,
            [],
          ] as any);
          ticketRepository.create.mockResolvedValue({
            id: 1,
            assigneeId: 1,
            status: TicketStatus.open,
            companyId: 1,
          } as any);

          // Act
          await service.create(createDto);

          // Assert
          expect(userRepository.findByCompanyAndRole).toHaveBeenCalledWith(
            1,
            testCase.expectedRole,
          );

          // Reset mocks for next iteration
          jest.clearAllMocks();
        }
      });
    });

    describe('error handling', () => {
      it('should propagate repository errors', async () => {
        // Arrange
        const createDto: CreateTicketDto = {
          companyId: 1,
          type: TicketType.managementReport,
        };

        userRepository.findByCompanyAndRole.mockRejectedValue(
          new Error('Database connection failed'),
        );

        // Act & Assert
        await expect(service.create(createDto)).rejects.toThrow(
          'Database connection failed',
        );
      });

      it('should handle ticket creation failure', async () => {
        // Arrange
        const createDto: CreateTicketDto = {
          companyId: 1,
          type: TicketType.managementReport,
        };

        userRepository.findByCompanyAndRole.mockResolvedValue([
          mockUser as any,
        ]);
        ticketRepository.create.mockRejectedValue(
          new Error('Ticket creation failed'),
        );

        // Act & Assert
        await expect(service.create(createDto)).rejects.toThrow(
          'Ticket creation failed',
        );
      });
    });
  });
});
