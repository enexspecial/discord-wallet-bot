import { Logger } from '../../utils/Logger';

describe('Logger', () => {
  let logger: Logger;
  let consoleSpy: jest.SpyInstance;

  beforeEach(() => {
    logger = new Logger();
    consoleSpy = jest.spyOn(console, 'log').mockImplementation();
  });

  afterEach(() => {
    consoleSpy.mockRestore();
  });

  describe('info', () => {
    it('should log info messages with timestamp', () => {
      logger.info('Test message');
      
      expect(consoleSpy).toHaveBeenCalledWith(
        expect.stringMatching(/\[\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z\] INFO: Test message/)
      );
    });

    it('should include data when provided', () => {
      const testData = { key: 'value' };
      logger.info('Test message', testData);
      
      expect(consoleSpy).toHaveBeenCalledWith(
        expect.stringMatching(/\[\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z\] INFO: Test message \| {"key":"value"}/)
      );
    });
  });

  describe('error', () => {
    it('should log error messages', () => {
      const errorSpy = jest.spyOn(console, 'error').mockImplementation();
      
      logger.error('Test error');
      
      expect(errorSpy).toHaveBeenCalledWith(
        expect.stringMatching(/\[\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z\] ERROR: Test error/)
      );
      
      errorSpy.mockRestore();
    });
  });

  describe('warn', () => {
    it('should log warning messages', () => {
      const warnSpy = jest.spyOn(console, 'warn').mockImplementation();
      
      logger.warn('Test warning');
      
      expect(warnSpy).toHaveBeenCalledWith(
        expect.stringMatching(/\[\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z\] WARN: Test warning/)
      );
      
      warnSpy.mockRestore();
    });
  });

  describe('debug', () => {
    it('should log debug messages in development', () => {
      const originalEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'development';
      
      const debugSpy = jest.spyOn(console, 'debug').mockImplementation();
      
      logger.debug('Test debug');
      
      expect(debugSpy).toHaveBeenCalledWith(
        expect.stringMatching(/\[\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z\] DEBUG: Test debug/)
      );
      
      debugSpy.mockRestore();
      process.env.NODE_ENV = originalEnv;
    });

    it('should not log debug messages in production', () => {
      const originalEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'production';
      
      const debugSpy = jest.spyOn(console, 'debug').mockImplementation();
      
      logger.debug('Test debug');
      
      expect(debugSpy).not.toHaveBeenCalled();
      
      debugSpy.mockRestore();
      process.env.NODE_ENV = originalEnv;
    });
  });

  describe('specialized logging', () => {
    it('should log discord messages with prefix', () => {
      logger.discord('Test discord message');
      
      expect(consoleSpy).toHaveBeenCalledWith(
        expect.stringMatching(/\[\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z\] INFO: \[DISCORD\] Test discord message/)
      );
    });

    it('should log database messages with prefix', () => {
      logger.database('Test database message');
      
      expect(consoleSpy).toHaveBeenCalledWith(
        expect.stringMatching(/\[\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z\] INFO: \[DATABASE\] Test database message/)
      );
    });

    it('should log webhook messages with prefix', () => {
      logger.webhook('Test webhook message');
      
      expect(consoleSpy).toHaveBeenCalledWith(
        expect.stringMatching(/\[\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z\] INFO: \[WEBHOOK\] Test webhook message/)
      );
    });

    it('should log server messages with prefix', () => {
      logger.server('Test server message');
      
      expect(consoleSpy).toHaveBeenCalledWith(
        expect.stringMatching(/\[\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z\] INFO: \[SERVER\] Test server message/)
      );
    });
  });
});
