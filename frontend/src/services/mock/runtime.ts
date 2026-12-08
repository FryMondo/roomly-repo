import { ApiError } from '@/api/apiError';
import { getDevSettings } from '@/services/devSettingsStore';

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

export interface MockRuntimeOptions {
  /** 'read' ignores the conflict scenario; 'write' rejects with 409 Conflict when scenario === 'conflict'. */
  kind?: 'read' | 'write';
  /** Allow 'empty' scenario to signal an empty collection for list operations. */
  allowEmpty?: boolean;
}

export async function applyMockRuntime(
  options: MockRuntimeOptions = {},
): Promise<{ forceEmpty: boolean }> {
  const { delayMs, scenario } = getDevSettings();

  if (delayMs > 0) {
    await wait(delayMs);
  }

  if (scenario === 'unavailable') {
    throw ApiError.fromStatus(503);
  }

  if (scenario === 'error') {
    throw ApiError.fromStatus(500);
  }

  if (options.kind === 'write' && scenario === 'conflict') {
    throw ApiError.fromStatus(409);
  }

  return {
    forceEmpty: Boolean(options.allowEmpty && scenario === 'empty'),
  };
}
