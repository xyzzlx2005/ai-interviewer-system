"""Fix truncated JSON chunks 01 and 06."""
import json
from pathlib import Path

def fix_truncated_json(filepath):
    """Try to fix a truncated JSON file by finding the last complete object."""
    content = filepath.read_text(encoding='utf-8-sig')
    
    # Strategy: find the last complete node by looking for closing braces
    # Try different truncation points
    
    # Method 1: Find last complete node in nodes array
    # Look for pattern: "id": "...", "label": "...", ... }
    last_good_pos = -1
    
    # Find all positions where a node object ends (closing brace after attributes)
    search_patterns = [
        '"confidence": 1.0\n    }',
        '"confidence": 0.5\n    }',
        '"confidence": 0.8\n    }',
        '"confidence": 0.7\n    }',
        '"confidence": 0.9\n    }',
        '"confidence": 0.6\n    }',
    ]
    
    for pattern in search_patterns:
        pos = content.rfind(pattern)
        if pos > last_good_pos:
            last_good_pos = pos
    
    if last_good_pos > 0:
        # Find the closing brace of this object
        end_pos = content.find('}', last_good_pos + len(pattern) - 2)
        if end_pos > 0:
            # Truncate here and add closing brackets
            truncated = content[:end_pos+1]
            # Add closing arrays and object
            truncated += '\n  ],\n  "edges": [],\n  "hyperedges": [],\n  "input_tokens": 0,\n  "output_tokens": 0\n}'
            
            try:
                data = json.loads(truncated)
                return truncated, len(data.get('nodes', [])), len(data.get('edges', []))
            except json.JSONDecodeError:
                pass
    
    # Method 2: Try to find any valid JSON by progressively truncating
    # Look for the last occurrence of a complete edge or node
    for marker in ['\n  ],\n  "edges":', '\n    }\n  ]']:
        pos = content.rfind(marker)
        if pos > 0:
            if '"edges":' in marker:
                # We're at the edges array, truncate nodes here
                truncated = content[:pos] + '\n  ],\n  "edges": [],\n  "hyperedges": [],\n  "input_tokens": 0,\n  "output_tokens": 0\n}'
            else:
                # We're at the end of nodes array
                truncated = content[:pos + len('\n    }')] + '\n  ],\n  "edges": [],\n  "hyperedges": [],\n  "input_tokens": 0,\n  "output_tokens": 0\n}'
            
            try:
                data = json.loads(truncated)
                return truncated, len(data.get('nodes', [])), len(data.get('edges', []))
            except json.JSONDecodeError:
                continue
    
    return None, 0, 0

# Fix chunks 01 and 06
for chunk_id in [1, 6]:
    f = Path(f'graphify-out/.graphify_chunk_{chunk_id:02d}.json')
    print(f'\n=== Chunk {chunk_id:02d} ===')
    print(f'File size: {f.stat().st_size} bytes')
    
    fixed, nodes, edges = fix_truncated_json(f)
    if fixed:
        print(f'Fixed! {nodes} nodes, {edges} edges')
        f.write_text(fixed, encoding='utf-8')
        print('Saved fixed version')
    else:
        print('Could not fix automatically - will skip during merge')
