export class Logger {
  private getTimestamp(): string {
    return new Date().toISOString();
  }

  private formatMessage(level: string, message: string, data?: any): string {
    const timestamp = this.getTimestamp();
    const dataString = data ? ` | ${JSON.stringify(data)}` : '';
    return `[${timestamp}] ${level}: ${message}${dataString}`;
  }

  info(message: string, data?: any): void {
    console.log(this.formatMessage('INFO', message, data));
  }

  warn(message: string, data?: any): void {
    console.warn(this.formatMessage('WARN', message, data));
  }

  error(message: string, error?: any): void {
    console.error(this.formatMessage('ERROR', message, error));
  }

  debug(message: string, data?: any): void {
    if (process.env.NODE_ENV === 'development') {
      console.debug(this.formatMessage('DEBUG', message, data));
    }
  }

  // Specialized logging methods for different components
  discord(message: string, data?: any): void {
    this.info(`[DISCORD] ${message}`, data);
  }

  database(message: string, data?: any): void {
    this.info(`[DATABASE] ${message}`, data);
  }

  webhook(message: string, data?: any): void {
    this.info(`[WEBHOOK] ${message}`, data);
  }

  server(message: string, data?: any): void {
    this.info(`[SERVER] ${message}`, data);
  }
}
