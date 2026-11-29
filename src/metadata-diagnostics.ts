const metadataPath = /^\/repo\/\d+\/(?:x86_64|aarch64)\/repodata\/(?:repomd\.xml|[0-9a-f]{64}-primary\.xml(?:\.gz)?)$/;

export class MetadataDiagnostics {
  private readonly started = performance.now();
  private readonly timings = new Map<string, number>();
  private readonly edgeId: string | undefined;

  static forRequest(request: Request): MetadataDiagnostics | undefined {
    const id = request.headers.get('X-Unified-Repo-Trace');
    if (!id || !/^[a-zA-Z0-9-]{1,64}$/.test(id)) return;
    if (request.method !== 'GET' && request.method !== 'HEAD') return;
    const path = new URL(request.url).pathname;
    if (!metadataPath.test(path)) return;
    return new MetadataDiagnostics(request, id, path);
  }

  private constructor(
    request: Request,
    private readonly id: string,
    private readonly path: string,
  ) {
    const edgeId = request.headers.get('EO-LOG-UUID');
    if (edgeId && /^\d{1,24}$/.test(edgeId)) this.edgeId = edgeId;
    this.stream = request.method === 'GET' && request.headers.get('X-Unified-Repo-Stream-Trace') === '1';
    this.record('start', { method: request.method, stream: this.stream });
  }

  private readonly stream: boolean;

  mark(stage: string, started: number, fields: Record<string, unknown> = {}): void {
    const duration = performance.now() - started;
    this.timings.set(stage, duration);
    this.record(stage, { durationMs: duration, ...fields });
  }

  body(data: Uint8Array<ArrayBuffer>): BodyInit {
    if (!this.stream) return data;

    // Pulls measure consumption by the response runtime, which can buffer ahead of the network.
    let offset = 0;
    return new ReadableStream<Uint8Array<ArrayBuffer>>({
      pull: (controller) => {
        if (offset === 0) this.record('body-first-pull', { bytes: data.length });
        const end = Math.min(offset + 64 * 1024, data.length);
        controller.enqueue(data.subarray(offset, end));
        offset = end;
        if (offset === data.length) {
          controller.close();
          this.record('body-last-pull', { bytes: offset });
        }
      },
      cancel: () => this.record('body-cancelled', { bytes: offset }),
    }, { highWaterMark: 0 });
  }

  finish(response: Response, bytes?: number): Response {
    const ready = performance.now() - this.started;
    this.timings.set('ready', ready);
    response.headers.set('X-Unified-Repo-Trace', this.id);
    response.headers.set('Server-Timing', [...this.timings].map(([stage, duration]) =>
      `${stage};dur=${duration.toFixed(2)}`).join(', '));
    this.record('response-ready', { status: response.status, bytes });
    return response;
  }

  private record(stage: string, fields: Record<string, unknown>): void {
    console.log(JSON.stringify({
      event: 'unified-repo-metadata',
      trace: this.id,
      edgeId: this.edgeId,
      path: this.path,
      stage,
      elapsedMs: performance.now() - this.started,
      ...fields,
    }));
  }
}
