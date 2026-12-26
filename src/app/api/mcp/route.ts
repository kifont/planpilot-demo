import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { createMcpServer } from "@/mcp/server";

const MAX_BODY_BYTES = 64 * 1024;

/**
 * Stateless MCP endpoint: every request gets its own server, so any instance can answer it.
 * Next.js answers GET and DELETE with 405, which tells MCP clients there is no server stream.
 */
export async function POST(request: Request): Promise<Response> {
  const transport = new WebStandardStreamableHTTPServerTransport({
    maxRequestBodySize: MAX_BODY_BYTES,
  });
  await createMcpServer().connect(transport);
  return transport.handleRequest(request);
}
