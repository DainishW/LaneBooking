import type { Route } from './+types/auth.$'
import { handleAuth } from '~/lib/auth.server'

// Auth.js handles its own routes (signin, signout, callback, session, csrf...)
// for both GET and POST under /auth/*.
export function loader({ request }: Route.LoaderArgs) {
  return handleAuth(request)
}

export function action({ request }: Route.ActionArgs) {
  return handleAuth(request)
}
