export function createApiRouter(routes, notFound) {
  return (request, response, pathname) => {
    const handler = routes[`${request.method} ${pathname}`]
    if (!handler) return notFound(response)
    return handler(request, response)
  }
}