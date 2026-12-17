import {
  httpStatus,
  JsonCodec,
  PROTOCOL_HEADER,
  PROTOCOL_HTTP_STATUS,
  parseProcedurePath,
  type RpcBodySource,
  type RpcCodec,
  type RpcEncodedBody,
} from '@ts-pf/http'
import {
  isAsyncIterable,
  isPFError,
  isUnexpectedError,
  PFError,
  PROTOCOL_VERSION,
  toWireError,
} from '@ts-pf/protocol'
import {
  type CallInterceptor,
  getProcedureMeta,
  type ImplementedProcedure,
  type ImplementedRouter,
  lookupProcedure,
  type ProcedureValidation,
  type RunProcedureOptions,
  runProcedure,
} from '@ts-pf/server'
import type { HandlerPlugin } from './plugins.js'
import { keepRequestAlive } from './request-lifetime.js'
import {
  closeUnsentStream,
  isStreamProcedure,
  streamCodecError,
} from './streams.js'

/**
 * `matched: false` only when the URL path is outside `prefix`: nothing ran (no
 * plugin, no context factory) and the body is unread, so the caller can hand
 * the same request to another handler. Every request inside the prefix is
 * `matched: true`, including 404 / 405 / error responses.
 */
export type HandleResult =
  | { matched: false; response?: undefined }
  | { matched: true; response: Response }

/** `FetchHandler` `onError` option. `context` is `unknown` like `HandlerPlugin`. */
export type FetchHandlerOnError = (
  error: unknown,
  info: { request: Request; path: readonly string[]; context: unknown },
) => void | Promise<void>

/**
 * What the pipeline steps have built so far for one request. Steps mutate it
 * in place, so the error path sees the latest wrapped `request` and the
 * context as far as it got (the factory result, then each `onContext`
 * replacement) — exactly what a throw mid-step leaves behind.
 */
type CallState<TCtx> = {
  request: Request
  context: TCtx | undefined
}

/**
 * `TCtx` is inferred from the router's context brand (the `$context<C>()`
 * type behind `impl.router()`), so `handle(request, { context })` is checked
 * against it. A tree not produced by `impl.router()` infers `unknown`. An
 * explicit `new FetchHandler<AppCtx>(app)` is still accepted when `AppCtx`
 * satisfies the router's context.
 */
export class FetchHandler<TCtx = unknown> {
  private readonly codec: RpcCodec
  private readonly plugins: HandlerPlugin[]
  private readonly interceptors: readonly CallInterceptor[]
  private readonly validation: ProcedureValidation | undefined
  private readonly onError: FetchHandlerOnError | undefined
  /** The codec says it cannot carry streams (`RpcCodec.streams === false`). */
  private readonly rejectsStreams: boolean
  /** The codec says it carries streams (`RpcCodec.streams === true`); its encoding is trusted. */
  private readonly carriesStreams: boolean

  constructor(
    private readonly router: ImplementedRouter<unknown, TCtx>,
    options?: {
      codec?: RpcCodec
      plugins?: HandlerPlugin[]
      interceptors?: readonly CallInterceptor[]
      validation?: ProcedureValidation
      /**
       * Side-effect hook for every error that becomes an error response.
       * Receives the original thrown value (before an unknown throw is
       * mapped to `INTERNAL`), including `METHOD_NOT_ALLOWED`, `NOT_FOUND`,
       * codec `BAD_REQUEST`, and `VALIDATION`. Runs after every
       * `HandlerPlugin.onError` (array order) and before the failure is
       * encoded. It cannot replace the response. A `Response` returned from
       * `HandlerPlugin.onRequest` is not an error to this hook, and a throw
       * from `onError` itself rejects `handle()`. Errors thrown after a
       * streamed response has started are written in-band by the codec
       * (unknown throws as `INTERNAL`) and do not reach this hook or the
       * default log.
       *
       * When omitted, `FetchHandler` logs with `console.error`: unknown
       * (non-`PFError`) throws, and `INTERNAL` `PFError`s (an output schema
       * failure under `validation.output`, invalid declared error `data`, or
       * an explicit `INTERNAL` throw). Declared and other protocol errors are
       * not logged. Passing `onError` replaces that default logging entirely.
       */
      onError?: FetchHandlerOnError
    },
  ) {
    this.codec = options?.codec ?? new JsonCodec()
    this.plugins = options?.plugins ?? []
    this.interceptors = options?.interceptors ?? []
    this.validation = options?.validation
    this.onError = options?.onError
    this.rejectsStreams = this.codec.streams === false
    this.carriesStreams = this.codec.streams === true
  }

  /**
   * The call pipeline (see the ts-pf-library skill, "Call pipeline"): each numbered
   * step is a method below. Any throw from steps 0–5, including
   * `METHOD_NOT_ALLOWED`, `NOT_FOUND`, codec `BAD_REQUEST`, and an
   * `onResponse` plugin on the success path, takes the step-6 error path.
   */
  async handle(
    request: Request,
    opts: {
      prefix: string
      context: TCtx | ((req: Request) => TCtx | Promise<TCtx>)
    },
  ): Promise<HandleResult> {
    const url = new URL(request.url)
    const path = parseProcedurePath(url.pathname, opts.prefix)
    if (path === null) {
      return { matched: false }
    }

    const state: CallState<TCtx> = { request, context: undefined }
    // The plugin steps (0, 1's onProcedure, 3, 7) are skipped outright, not awaited as
    // no-ops, when there are no plugins: that is the common unary path.
    const hasPlugins = this.plugins.length > 0
    try {
      // 0. HandlerPlugin.onRequest: wrap the request or short-circuit (CORS preflight)
      const shortCircuit = hasPlugins
        ? await this.applyOnRequest(state)
        : undefined
      if (shortCircuit !== undefined) {
        return await this.respond(state, shortCircuit)
      }
      // 1. method, then protocol version, then procedure, then the codec's
      //    stream support: a 405, 400, or 404 answers before the body is read
      assertPost(state.request)
      assertProtocolVersion(state.request)
      const procedure = this.lookup(path)
      if (this.rejectsStreams && isStreamProcedure(procedure)) {
        throw streamCodecError()
      }
      //    last in step 1, HandlerPlugin.onProcedure: refuse from the
      //    procedure's meta, still before the body and the context factory
      const refused = hasPlugins
        ? await this.applyOnProcedure(state, path, procedure)
        : undefined
      if (refused !== undefined) {
        return await this.respond(state, refused)
      }
      // 2. decode the body
      const decoded = await this.codec.decodeRequest(bodySource(state.request))
      // 3. context factory, then HandlerPlugin.onContext
      state.context = await resolveContext(state.request, opts.context)
      if (hasPlugins) {
        await this.applyOnContext(state)
      }
      // 4–5. call-interceptor onion around runProcedure, then encode
      const output = await this.run(procedure, decoded.input, state)
      return await this.respond(
        state,
        await this.successResponse(output, state.request),
      )
    } catch (error) {
      // 6. HandlerPlugin.onError, then onError or the default log, then encode the failure
      await this.reportError(error, state, path)
      return this.respond(state, await this.errorResponse(error))
    }
  }

  /** Step 0. Returns a plugin's short-circuit `Response`; `state.request` holds the latest wrap. */
  private async applyOnRequest(
    state: CallState<TCtx>,
  ): Promise<Response | undefined> {
    for (const plugin of this.plugins) {
      const result = await plugin.onRequest?.({ request: state.request })
      if (result instanceof Response) {
        return result
      }
      if (result instanceof Request) {
        keepRequestAlive(result, state.request)
        state.request = result
      }
    }
    return undefined
  }

  /**
   * Step 1, lookup third. Prefix matched but no procedure at `path`:
   * `NOT_FOUND` (no call interceptors). Runs before decode, so an unknown
   * path never buffers or parses the body.
   */
  private lookup(path: string[]) {
    const procedure = lookupProcedure(this.router, path)
    if (!procedure) {
      throw new PFError({
        code: 'NOT_FOUND',
        message: 'Procedure not found',
      })
    }
    return procedure
  }

  /** Step 1, last. The first `onProcedure` that returns a `Response` answers; later ones do not run. */
  private async applyOnProcedure(
    state: CallState<TCtx>,
    path: readonly string[],
    procedure: ImplementedProcedure,
  ): Promise<Response | undefined> {
    const meta = getProcedureMeta(procedure)
    for (const plugin of this.plugins) {
      const result = await plugin.onProcedure?.({
        request: state.request,
        path,
        meta,
      })
      if (result instanceof Response) {
        return result
      }
    }
    return undefined
  }

  /** Step 3. Each `onContext` may replace the context (header bags). */
  private async applyOnContext(state: CallState<TCtx>): Promise<void> {
    for (const plugin of this.plugins) {
      const next = await plugin.onContext?.({
        request: state.request,
        context: state.context,
      })
      if (next !== undefined) {
        state.context = next as TCtx
      }
    }
  }

  /** Step 4. `runProcedure` with the request signal, interceptors, and validation. */
  private run(
    procedure: ReturnType<typeof this.lookup>,
    input: unknown,
    state: CallState<TCtx>,
  ): Promise<unknown> {
    const runOpts: RunProcedureOptions = { signal: state.request.signal }
    if (this.interceptors.length > 0) {
      runOpts.interceptors = this.interceptors
    }
    if (this.validation) {
      runOpts.validation = this.validation
    }
    return runProcedure(procedure, input, state.context, runOpts)
  }

  /**
   * Step 5. Unless the codec declares `streams: true`, a stream output it did
   * not encode as a `ReadableStream` (a codec that leaves `streams` unset, or
   * a contract that does not declare `stream()`) is closed and answered like
   * the step-1 stream check, never as a 200 with a non-stream body. A streamed
   * body keeps the request alive, so its `signal` still fires mid-stream.
   */
  private async successResponse(
    output: unknown,
    request: Request,
  ): Promise<Response> {
    const encoded = await this.codec.encodeSuccess(output)
    if (encoded.body instanceof ReadableStream) {
      keepRequestAlive(encoded.body, request)
    }
    if (
      !this.carriesStreams &&
      isAsyncIterable(output) &&
      !(encoded.body instanceof ReadableStream)
    ) {
      closeUnsentStream(output)
      throw streamCodecError()
    }
    return encodedResponse(encoded, 200)
  }

  /** Step 6, side effects: `HandlerPlugin.onError` in array order, then `onError` or the default log. */
  private async reportError(
    error: unknown,
    state: CallState<TCtx>,
    path: readonly string[],
  ): Promise<void> {
    for (const plugin of this.plugins) {
      await plugin.onError?.(
        state.context === undefined
          ? { request: state.request, error }
          : { request: state.request, error, context: state.context },
      )
    }
    if (this.onError) {
      await this.onError(error, {
        request: state.request,
        path,
        context: state.context,
      })
      return
    }
    this.logError(error, path)
  }

  private logError(error: unknown, path: readonly string[]): void {
    if (!isUnexpectedError(error)) {
      return
    }
    const where = `"${path.join('/')}"`
    if (!isPFError(error)) {
      console.error(`[ts-pf/server-http] Unhandled error in ${where}:`, error)
      return
    }
    const causes =
      this.validation?.output === true
        ? 'output schema failure, invalid declared error data, or an INTERNAL throw'
        : 'invalid declared error data or an INTERNAL throw'
    console.error(
      `[ts-pf/server-http] INTERNAL error in ${where} (${causes}):`,
      error,
    )
  }

  /** Step 6, response: `toWireError` maps an unknown throw to `INTERNAL`; its status follows. */
  private async errorResponse(error: unknown): Promise<Response> {
    return encodedResponse(
      await this.codec.encodeFailure(toWireError(error)),
      isPFError(error) ? httpStatus(error) : PROTOCOL_HTTP_STATUS.INTERNAL,
    )
  }

  /** Step 7. Every matched `Response` (success, 405, errors, short-circuit) passes `onResponse`. */
  private async respond(
    state: CallState<TCtx>,
    response: Response,
  ): Promise<HandleResult> {
    if (this.plugins.length === 0) {
      return { matched: true, response }
    }
    return {
      matched: true,
      response: await this.applyOnResponse(
        state.request,
        response,
        state.context,
      ),
    }
  }

  private async applyOnResponse(
    request: Request,
    response: Response,
    context: TCtx | undefined,
  ): Promise<Response> {
    let current = response
    for (const plugin of this.plugins) {
      const next = await plugin.onResponse?.(
        context === undefined
          ? { request, response: current }
          : { request, response: current, context },
      )
      if (next) {
        current = next
      }
    }
    return current
  }
}

/** Step 1, method third. Thrown inside the pipeline so plugins and `onError` see 405s too. */
function assertPost(request: Request): void {
  if (request.method !== 'POST') {
    throw new PFError({
      code: 'METHOD_NOT_ALLOWED',
      message: 'Method not allowed',
    })
  }
}

/**
 * Step 1, version third. An absent `x-ts-pf-protocol` is accepted (curl,
 * non-ts-pf clients). A present value other than the supported major (after
 * trimming ASCII whitespace) is the same `BAD_REQUEST` the message handshake
 * answers, so a future-major client gets a diagnostic instead of a v1 decode.
 */
function assertProtocolVersion(request: Request): void {
  const version = request.headers.get(PROTOCOL_HEADER)
  if (version !== null && version.trim() !== PROTOCOL_VERSION) {
    throw new PFError({
      code: 'BAD_REQUEST',
      message: 'Unsupported protocol version',
    })
  }
}

/** Step 3, factory half: a value or a `(req) => ctx` function. */
function resolveContext<TCtx>(
  request: Request,
  context: TCtx | ((req: Request) => TCtx | Promise<TCtx>),
): TCtx | Promise<TCtx> {
  return typeof context === 'function'
    ? (context as (req: Request) => TCtx | Promise<TCtx>)(request)
    : context
}

function bodySource(request: Request): RpcBodySource {
  return {
    contentType: request.headers.get('content-type'),
    text: () => request.text(),
    formData: () => request.formData(),
    body: () => request.body,
  }
}

function encodedResponse(encoded: RpcEncodedBody, status: number): Response {
  const headers = new Headers()
  headers.set(PROTOCOL_HEADER, PROTOCOL_VERSION)
  if (!(encoded.body instanceof FormData)) {
    headers.set('content-type', encoded.contentType)
  }
  if (encoded.body instanceof ReadableStream) {
    headers.set('cache-control', 'no-cache, no-transform')
    headers.set('x-accel-buffering', 'no')
  }
  return new Response(encoded.body, { status, headers })
}
