import json
from pathlib import Path

# Read the truncated file
content = Path('graphify-out/.graphify_chunk_04.json').read_text(encoding='utf-8')

# Try to parse, if fails, truncate to last complete edge
try:
    data = json.loads(content)
    print(f"Chunk 04 is valid JSON: {len(data.get('nodes', []))} nodes, {len(data.get('edges', []))} edges")
except json.JSONDecodeError as e:
    print(f"Chunk 04 is truncated: {e}")
    # Find the last complete edge object
    # Look for the pattern of complete edge objects
    lines = content.split('\n')

    # Find where edges array ends or should end
    # We'll truncate to the last complete edge
    last_good_pos = content.rfind('"attributes": {"confidence": 1.0}\n    }')
    if last_good_pos > 0:
        # Find the closing brace of this edge object
        end_pos = content.find('}', last_good_pos + len('"attributes": {"confidence": 1.0}\n    '))
        if end_pos > 0:
            # Truncate here and add closing brackets
            truncated = content[:end_pos+1]
            # Add closing arrays and object
            truncated += '\n  ],\n  "hyperedges": [],\n  "input_tokens": 0,\n  "output_tokens": 0\n}'

            # Write fixed version
            Path('graphify-out/.graphify_chunk_04.json').write_text(truncated, encoding='utf-8')
            print("Fixed chunk 04")

            # Verify it's valid now
            data = json.loads(truncated)
            print(f"Verified: {len(data.get('nodes', []))} nodes, {len(data.get('edges', []))} edges")
