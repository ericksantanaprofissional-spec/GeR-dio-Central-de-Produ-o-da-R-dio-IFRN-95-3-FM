export async function parseApiResponse<T = Record<string, any>>(
  resp: Response,
  fallbackError: string
): Promise<T> {
  const raw = await resp.text();
  const trimmed = raw.trim();

  let data: unknown = null;
  let isJson = false;

  if (trimmed) {
    const contentType = (resp.headers.get('content-type') || '').toLowerCase();
    const looksLikeJson =
      contentType.includes('application/json') ||
      trimmed.startsWith('{') ||
      trimmed.startsWith('[');

    if (looksLikeJson) {
      try {
        data = JSON.parse(trimmed);
        isJson = true;
      } catch {
        isJson = false;
      }
    }
  }

  if (isJson && data !== null && typeof data === 'object') {
    if (!resp.ok) {
      const record = data as Record<string, unknown>;
      const msg =
        (typeof record.error === 'string' && record.error.trim()) ||
        (typeof record.message === 'string' && record.message.trim()) ||
        fallbackError;
      throw new Error(msg);
    }
    return data as T;
  }

  if (
    resp.status === 404 ||
    /the page could not be found|cannot\s+(get|post|put|patch|delete)\s+\/api|not_found/i.test(
      trimmed
    )
  ) {
    let routeLabel = '';
    try {
      if (resp.url) {
        routeLabel = ` (${new URL(resp.url).pathname})`;
      }
    } catch {
      routeLabel = '';
    }
    throw new Error(
      `O servidor da API não respondeu nesta rota${routeLabel} (HTTP 404). Verifique se você está acessando a URL com o backend Express ativo (ex.: preview de desenvolvimento) e tente novamente.`
    );
  }

  if (resp.status === 413) {
    throw new Error('O conteúdo enviado excede o limite permitido pelo servidor (HTTP 413).');
  }

  if (resp.status === 502 || resp.status === 503 || resp.status === 504) {
    throw new Error(
      `O serviço está temporariamente indisponível ou demorou demais para responder (HTTP ${resp.status}). Tente novamente em instantes.`
    );
  }

  if (!trimmed) {
    throw new Error(resp.ok ? 'O servidor retornou uma resposta vazia.' : fallbackError);
  }

  const plainCodeMatch = trimmed.match(/\b(FUNCTION_INVOCATION_FAILED|FUNCTION_INVOCATION_TIMEOUT|ERR_[A-Z_]+|INTERNAL_SERVER_ERROR)\b/);
  const detail = plainCodeMatch
    ? `HTTP ${resp.status}: ${plainCodeMatch[1]}`
    : `HTTP ${resp.status}: resposta inesperada do servidor`;

  throw new Error(`${fallbackError} (${detail}).`);
}
