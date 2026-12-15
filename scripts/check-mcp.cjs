// The SDK is installed separately from the production dependency graph.
const assert = require('node:assert/strict');
const { Client } = require('@modelcontextprotocol/sdk/client/index.js');
const { StreamableHTTPClientTransport } = require('@modelcontextprotocol/sdk/client/streamableHttp.js');

async function main() {
  const client = new Client({name:'frl-integration',version:'1.0.0'});
  const transport = new StreamableHTTPClientTransport(new URL('http://127.0.0.1:3000/api/mcp'));
  await client.connect(transport);
  try {
    const { tools } = await client.listTools();
    const cases = {
      search_records: [{q:'fragrance'}, []],
      search_approved_guides: [{q:'oudh'}, []],
      search_approved_checklists: [{locale:'ar'}, []],
      get_company_credibility: [{slug:'absent'}, null],
      get_record: [{kind:'company',slug:'absent'}, null],
      get_changes: [{}, {items:[],nextBefore:null}],
    };
    for (const [name,[args,expected]] of Object.entries(cases)) {
      assert.ok(tools.some(t=>t.name===name),name);
      const result = await client.callTool({name, arguments:args});
      assert.ok(!result.isError,name);
      assert.deepEqual(result.structuredContent.data,expected);
      assert.deepEqual(JSON.parse(result.content[0].text),expected);
    }
    console.log('JavaScript MCP SDK passed discovery and six read tools');
  } finally {
    await client.close();
  }
}
main().catch(error=>{ console.error(error); process.exitCode=1; });
