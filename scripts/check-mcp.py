"""Exercise the isolated application before loading the synthetic catalog."""
import asyncio
import json
from mcp import ClientSession
from mcp.client.streamable_http import streamable_http_client


async def verify():
    async with streamable_http_client("http://127.0.0.1:3000/api/mcp") as (read, write, _):
        async with ClientSession(read, write) as session:
            await session.initialize()
            tools = {tool.name for tool in (await session.list_tools()).tools}
            for name, args, expected in [
                ("search_records", {"q": "oud"}, []),
                ("search_approved_guides", {"country": "IN"}, []),
                ("search_approved_checklists", {"locale": "fr"}, []),
                ("get_record", {"kind": "product", "slug": "absent"}, None),
                ("get_company_credibility", {"slug": "absent"}, None),
                ("get_changes", {}, {"items": [], "nextBefore": None}),
            ]:
                assert name in tools
                result = await session.call_tool(name, args)
                assert not result.isError
                assert result.structuredContent["data"] == expected
                assert json.loads(result.content[0].text) == expected
    print("Python MCP SDK passed discovery and six read tools")


asyncio.run(verify())
