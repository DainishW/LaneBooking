import { type RouteConfig, index, route } from '@react-router/dev/routes'

export default [
  index('routes/home.tsx'),
  // Catch-all resource route that hands every /auth/* request to Auth.js.
  route('auth/*', 'routes/auth.$.tsx'),
] satisfies RouteConfig
