import { keepRequestAlive } from './request-lifetime.js'

export type FetchInterceptor = (ctx: {
  request: Request
  next: (request?: Request) => Promise<Response>
}) => Promise<Response>

export async function runInterceptors(
  interceptors: FetchInterceptor[],
  request: Request,
  send: (request: Request) => Promise<Response>,
): Promise<Response> {
  const run = (index: number, current: Request): Promise<Response> => {
    const interceptor = interceptors[index]
    if (!interceptor) {
      return send(current)
    }
    return interceptor({
      request: current,
      next: (nextRequest) => {
        const following = nextRequest ?? current
        keepRequestAlive(following, current)
        return run(index + 1, following)
      },
    })
  }
  return run(0, request)
}
