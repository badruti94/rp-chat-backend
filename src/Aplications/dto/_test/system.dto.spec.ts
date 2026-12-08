import {
  HealthCheckResponseDto,
  ModelsResponseDto,
  NineRouterModelDto,
} from '../system.dto';

describe('System DTO', () => {
  describe('HealthCheckResponseDto', () => {
    it('should create HealthCheckResponseDto object correctly', () => {
      // Arrange
      const payload: object = {
        status: 'ok',
        timestamp: '2026-09-27T20:39:31.757Z',
        uptime: 29.008932554,
      };

      // Action
      const dto = new HealthCheckResponseDto();
      Object.assign(dto, payload);

      // Assert
      expect(dto.status).toEqual('ok');
      expect(dto.timestamp).toEqual('2026-09-27T20:39:31.757Z');
      expect(dto.uptime).toEqual(29.008932554);
    });

    it('should declare every field as an own property before assignment', () => {
      // Action
      const dto = new HealthCheckResponseDto();

      // Assert
      expect(Object.keys(dto)).toEqual(['status', 'timestamp', 'uptime']);
    });
  });

  describe('NineRouterModelDto', () => {
    it('should create NineRouterModelDto object correctly', () => {
      // Arrange
      const payload: object = { id: 'gcli/grok-4.7', object: 'model' };

      // Action
      const dto = new NineRouterModelDto();
      Object.assign(dto, payload);

      // Assert
      expect(dto.id).toEqual('gcli/grok-4.7');
      expect(dto.object).toEqual('model');
    });

    it('should keep optional object undefined when omitted', () => {
      // Action
      const dto = new NineRouterModelDto();
      dto.id = 'gcli/grok-4.7';

      // Assert
      expect(dto.id).toEqual('gcli/grok-4.7');
      expect(dto.object).toBeUndefined();
    });
  });

  describe('ModelsResponseDto', () => {
    it('should hold an empty model list without failing', () => {
      // Action
      const dto = new ModelsResponseDto();
      dto.message = 'Daftar model 9Router';
      dto.data = [];

      // Assert
      expect(dto.data).toHaveLength(0);
    });
  });
});
