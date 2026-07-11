import json, glob
from pathlib import Path

chunks = sorted(glob.glob('graphify-out/.graphify_chunk_*.json'))
all_nodes, all_edges, all_hyperedges = [], [], []
total_in, total_out = 0, 0
valid_chunks = 0
failed_chunks = []

for c in chunks:
    try:
        content = Path(c).read_text(encoding='utf-8')
        d = json.loads(content)

        # Handle both dict and list formats
        if isinstance(d, list):
            # If it's a list, wrap it in a dict
            d = {'nodes': d, 'edges': [], 'hyperedges': [], 'input_tokens': 0, 'output_tokens': 0}
        elif not isinstance(d, dict):
            print(f"WARNING: Skipping {c}: unexpected type {type(d)}")
            continue

        all_nodes += d.get('nodes', [])
        all_edges += d.get('edges', [])
        all_hyperedges += d.get('hyperedges', [])
        total_in += d.get('input_tokens', 0)
        total_out += d.get('output_tokens', 0)
        valid_chunks += 1
    except json.JSONDecodeError as e:
        failed_chunks.append((c, str(e)))
        print(f"WARNING: Skipping {c}: {e}")
    except Exception as e:
        failed_chunks.append((c, str(e)))
        print(f"WARNING: Skipping {c}: {type(e).__name__}: {e}")

Path('graphify-out/.graphify_semantic_new.json').write_text(json.dumps({
    'nodes': all_nodes, 'edges': all_edges, 'hyperedges': all_hyperedges,
    'input_tokens': total_in, 'output_tokens': total_out,
}, indent=2, ensure_ascii=False), encoding='utf-8')

print(f'\nMerge Summary:')
print(f'  Valid chunks: {valid_chunks}/{len(chunks)}')
print(f'  Failed chunks: {len(failed_chunks)}')
if failed_chunks:
    for chunk, err in failed_chunks:
        print(f'    - {chunk}: {err[:100]}')
print(f'  Total tokens: {total_in:,} in / {total_out:,} out')
print(f'  Total entities: {len(all_nodes)} nodes, {len(all_edges)} edges, {len(all_hyperedges)} hyperedges')
