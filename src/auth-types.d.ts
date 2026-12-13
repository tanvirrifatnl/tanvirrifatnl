import type { DefaultSession } from 'next-auth'

declare module 'next-auth' {
  interface User {
    clientId?: number
  }

  interface Session {
    user: DefaultSession['user'] & {
      clientId?: number
    }
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    clientId?: number
  }
}
