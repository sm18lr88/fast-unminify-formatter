export interface Logger {
  info(message: string): void;
  warn(message: string, error?: unknown): void;
}

export interface OutputChannelLike {
  appendLine(value: string): void;
}

export function createLogger(channel: OutputChannelLike): Logger {
  return {
    info(message: string): void {
      channel.appendLine(`[info] ${message}`);
    },
    warn(message: string, error?: unknown): void {
      const suffix = error ? ` ${formatError(error)}` : "";
      channel.appendLine(`[warn] ${message}${suffix}`);
    }
  };
}

export function formatError(error: unknown): string {
  if (error instanceof Error) {
    return error.stack ?? error.message;
  }

  return String(error);
}
