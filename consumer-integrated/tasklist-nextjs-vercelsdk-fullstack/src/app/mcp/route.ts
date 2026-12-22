import { createMcpHandler, withMcpAuth } from 'mcp-handler';
import { getStytchClient } from '@/lib/stytch';
import { initializeMCPServer } from '@/lib/TaskMCP';
import { AuthInfo } from '@modelcontextprotocol/sdk/server/auth/types.js';

const authenticatedHandler = withMcpAuth(
  createMcpHandler(initializeMCPServer),
  async (_, token): Promise<AuthInfo | undefined> => {
    if (!token) return;
    try {
      const { audience, scope, expires_at, ...rest } = await getStytchClient().idp.introspectTokenLocal(token);
      console.info('Stytch MCP verified', { client: audience, expires_at, scope });
      return {
        token,
        clientId: audience as string,
        scopes: scope.split(' '),
        expiresAt: expires_at,
        extra: rest,
      } satisfies AuthInfo;
    } catch {
      console.info('Stytch MCP bearer token rejected');
      return undefined;
    }
  },
  { required: true },
);

// Next.js resolves request URLs to the bind address behind Render's proxy.
// Advertise the public discovery endpoint on the SDK's authentication challenge.
async function handler(req: Request) {
  const response = await authenticatedHandler(req);
  const publicOrigin = process.env.RENDER_EXTERNAL_URL;
  const challenge = response.headers.get('WWW-Authenticate');
  if (response.status === 401 && publicOrigin && challenge) {
    const metadata = new URL('/.well-known/oauth-protected-resource/mcp', publicOrigin);
    response.headers.set('WWW-Authenticate', challenge.replace(/resource_metadata="[^"]+"/, `resource_metadata="${metadata.href}"`));
  }
  return response;
}

export { handler as GET, handler as POST, handler as DELETE };
