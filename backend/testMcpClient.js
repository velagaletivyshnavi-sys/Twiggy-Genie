
const { Client } = require("@modelcontextprotocol/sdk/client/index.js");

const {
  StreamableHTTPClientTransport
} = require("@modelcontextprotocol/sdk/client/streamableHttp.js");

async function testMCP() {
  const token = process.env.TEST_TOKEN;

  if (!token) {
    throw new Error("TEST_TOKEN is missing");
  }

  const client = new Client({
    name: "twiggy-genie-test",
    version: "1.0.0"
  });

  const transport = new StreamableHTTPClientTransport(
    new URL("http://localhost:3001/mcp"),
    {
      requestInit: {
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
    }
  );

  try {
    await client.connect(transport);

    console.log("MCP CONNECTED!");

    const tools = await client.listTools();

    console.log("\nAVAILABLE MCP TOOLS:");

    tools.tools.forEach((tool, index) => {
      console.log(`${index + 1}. ${tool.name}`);
      console.log(`   ${tool.description}`);
    });

    console.log("\nTOTAL TOOLS:", tools.tools.length);
    console.log("\nMCP TEST CLIENT READY!");

  } catch (error) {
    console.error("MCP TEST FAILED:", error.message);
  } finally {
    await client.close();
  }
}

testMCP();
