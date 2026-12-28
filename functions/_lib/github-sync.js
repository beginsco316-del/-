const api = "https://api.github.com";

async function github(env, path, options = {}) {
  const response = await fetch(api + path, {
    ...options,
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: "Bearer " + env.GITHUB_TOKEN,
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "beginsdesign-photo-sync",
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers
    }
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(`GitHub sync failed (${response.status}): ${result.message || "request error"}`);
  return result;
}

function base64(bytes) {
  let binary = "";
  const chunkSize = 0x8000;
  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + chunkSize));
  }
  return btoa(binary);
}

async function createBlob(env, repository, content) {
  const result = await github(env, `/repos/${repository}/git/blobs`, {
    method: "POST",
    body: JSON.stringify({ content, encoding: "base64" })
  });
  return result.sha;
}

export async function saveContentToGitHub(env, content) {
  const repository = env.GITHUB_REPOSITORY;
  const branch = env.GITHUB_BRANCH || "main";
  if (!env.GITHUB_TOKEN || !/^[\w.-]+\/[\w.-]+$/.test(repository || "")) {
    throw new Error("GitHub 저장 연결이 설정되지 않았습니다. GITHUB_TOKEN과 GITHUB_REPOSITORY를 등록해주세요.");
  }

  const ref = await github(env, `/repos/${repository}/git/ref/heads/${encodeURIComponent(branch)}`);
  const parent = await github(env, `/repos/${repository}/git/commits/${ref.object.sha}`);
  const files = [];
  const jsonBytes = new TextEncoder().encode(JSON.stringify(content, null, 2) + "\n");
  files.push({ path: "data/site-content.json", mode: "100644", type: "blob", sha: await createBlob(env, repository, base64(jsonBytes)) });

  const managedIds = new Set();
  const allItems = [...content.photos, ...content.projects.flatMap((item) => [item, ...(item.gallery || [])])];
  for (const item of allItems) {
    const match = item.image.match(/^\/?managed-photos\/([a-f0-9-]{36})$/i);
    if (match) managedIds.add(match[1]);
  }

  const manifest = await github(env, `/repos/${repository}/contents/data/photo-assets.json?ref=${parent.sha}`);
  const assets = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(manifest.content), c => c.charCodeAt(0))));
  for (const id of managedIds) {
    const key = "/managed-photos/" + id;
    if (assets[key]) continue;
    const bytes = await env.PHOTOS.get(id, {type:"arrayBuffer"});
    if (!bytes) throw new Error("저장된 사진을 찾지 못했습니다.");
    const data = new Uint8Array(bytes);
    const ext = data[0] === 137 ? "png" : data[0] === 255 ? "jpg" : "webp";
    const path = "project-assets/" + id + "." + ext;
    const sha = await createBlob(env, repository, base64(data));
    files.push({ path, mode:"100644",type:"blob",sha });
    files.push({ path:key.slice(1),mode:"100644",type:"blob",sha });
    assets[key] = "/" + path;
  }
  files.push({path:"data/photo-assets.json",mode:"100644",type:"blob",content:JSON.stringify(assets,null,2)});
  const tree = await github(env, `/repos/${repository}/git/trees`, {
    method: "POST",
    body: JSON.stringify({ base_tree: parent.tree.sha, tree: files })
  });
  const commit = await github(env, `/repos/${repository}/git/commits`, {
    method: "POST",
    body: JSON.stringify({
      message: "Save homepage photos from admin",
      tree: tree.sha,
      parents: [ref.object.sha]
    })
  });
  await github(env, `/repos/${repository}/git/refs/heads/${encodeURIComponent(branch)}`, {
    method: "PATCH",
    body: JSON.stringify({ sha: commit.sha, force: false })
  });
  return commit.sha;
}

