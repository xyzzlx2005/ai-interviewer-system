import json
from pathlib import Path

# Read uncached files
uncached = Path('graphify-out/.graphify_uncached.txt').read_text(encoding='utf-8').strip().split('\n')

# Separate docs and images
doc_files = [f for f in uncached if not f.endswith(('.jpg', '.jpeg', '.png', '.svg', '.webp', '.gif'))]
image_files = [f for f in uncached if f.endswith(('.jpg', '.jpeg', '.png', '.svg', '.webp', '.gif'))]

print(f"Doc files: {len(doc_files)}")
print(f"Image files: {len(image_files)}")

# Split docs into chunks of 25
chunk_size = 25
doc_chunks = [doc_files[i:i+chunk_size] for i in range(0, len(doc_files), chunk_size)]

# Each image is its own chunk
image_chunks = [[f] for f in image_files]

all_chunks = doc_chunks + image_chunks

print(f"Total chunks: {len(all_chunks)} (doc: {len(doc_chunks)}, image: {len(image_chunks)})")

# Save chunk info for subagents
chunk_info = []
for idx, chunk_files in enumerate(all_chunks, 1):
    chunk_path = f"D:\\IDEA专业版\\项目\\AI模拟面试官与职业规划系统\\graphify-out\\.graphify_chunk_{idx:02d}.json"
    chunk_info.append({
        'chunk_num': idx,
        'total_chunks': len(all_chunks),
        'files': chunk_files,
        'chunk_path': chunk_path,
        'is_image_chunk': len(chunk_files) == 1 and chunk_files[0].endswith(('.jpg', '.jpeg', '.png', '.svg', '.webp', '.gif'))
    })

Path('graphify-out/.graphify_chunk_info.json').write_text(
    json.dumps(chunk_info, indent=2, ensure_ascii=False),
    encoding='utf-8'
)

print(f"Chunk info saved to .graphify_chunk_info.json")
print(f"First 6 chunks ready for batch 1")
