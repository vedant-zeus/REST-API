const express = require("express");
const cors = require("cors"); 
const app = express();

app.use(express.json());
app.use(cors()); 

const USER_ID = "va5726";
const EMAIL_ID = "va5726@srmist.edu.in";
const COLLEGE_ROLL_NUMBER = "RA2311003010643";


function isValidEdge(s) {
  return /^[A-Z]->[A-Z]$/.test(s);
}

function buildTree(node, children, visited = new Set()) {
  if (visited.has(node)) return {};
  visited.add(node);
  const obj = {};
  for (const child of children[node] || []) {
    obj[child] = buildTree(child, children, visited);
  }
  return obj;
}

function depth(node, children, memo = {}) {
  if (node in memo) return memo[node];
  const kids = children[node] || [];
  if (kids.length === 0) return (memo[node] = 1);
  return (memo[node] = 1 + Math.max(...kids.map((c) => depth(c, children, memo))));
}

function hasCycle(nodes, children) {
  const color = {}; // 0=white, 1=gray, 2=black
  for (const n of nodes) color[n] = 0;

  function dfs(u) {
    color[u] = 1;
    for (const v of children[u] || []) {
      if (!nodes.has(v)) continue;
      if (color[v] === 1) return true;
      if (color[v] === 0 && dfs(v)) return true;
    }
    color[u] = 2;
    return false;
  }

  for (const n of nodes) {
    if (color[n] === 0 && dfs(n)) return true;
  }
  return false;
}


function findComponents(allNodes, children) {
  const visited = new Set();
  const components = [];

  const undirected = {};
  for (const n of allNodes) undirected[n] = new Set();
  for (const [parent, kids] of Object.entries(children)) {
    for (const kid of kids) {
      if (undirected[parent]) undirected[parent].add(kid);
      if (undirected[kid]) undirected[kid].add(parent);
    }
  }

  for (const start of [...allNodes].sort()) {
    if (visited.has(start)) continue;
    const component = new Set();
    const queue = [start];
    while (queue.length) {
      const n = queue.shift();
      if (visited.has(n)) continue;
      visited.add(n);
      component.add(n);
      for (const nb of undirected[n] || []) {
        if (!visited.has(nb)) queue.push(nb);
      }
    }
    components.push(component);
  }
  return components;
}


function processData(data) {
  const invalid_entries = [];
  const duplicate_edges = [];
  const seen = new Set();

 
  const children = {};
  
  const parentOf = {};
  const allNodes = new Set();

  for (const raw of data) {
    const entry = typeof raw === "string" ? raw.trim() : String(raw).trim();

   
    if (!isValidEdge(entry)) {
      
      if (/^[A-Z]->[A-Z]$/.test(entry) && entry[0] === entry[3]) {
        invalid_entries.push(entry);
        continue;
      }
      invalid_entries.push(entry);
      continue;
    }

    const [parent, child] = entry.split("->");

    
    if (parent === child) {
      invalid_entries.push(entry);
      continue;
    }

    
    if (seen.has(entry)) {
      if (!duplicate_edges.includes(entry)) duplicate_edges.push(entry);
      continue;
    }
    seen.add(entry);

    
    if (parentOf[child] !== undefined) {
    
      continue;
    }

    parentOf[child] = parent;
    if (!children[parent]) children[parent] = [];
    children[parent].push(child);
    allNodes.add(parent);
    allNodes.add(child);
  }

  
  const hierarchies = [];

  if (allNodes.size === 0) {
    return { invalid_entries, duplicate_edges, hierarchies, summary: { total_trees: 0, total_cycles: 0, largest_tree_root: null } };
  }

  
  const components = findComponents(allNodes, children);

  let total_trees = 0;
  let total_cycles = 0;
  let largestDepth = -1;
  let largest_tree_root = null;

  for (const component of components) {
    const cyclic = hasCycle(component, children);

    if (cyclic) {
     
      const roots = [...component].filter((n) => !component.has(parentOf[n]));
      const root = roots.length > 0 ? roots.sort()[0] : [...component].sort()[0];

      hierarchies.push({ root, tree: {}, has_cycle: true });
      total_cycles++;
    } else {
      
      const roots = [...component].filter((n) => parentOf[n] === undefined || !component.has(parentOf[n]));
      const root = roots.sort()[0]; 

      const tree = {};
      tree[root] = buildTree(root, children);
      
      const treeObj = buildTree(root, children);

      const d = depth(root, children);

      hierarchies.push({ root, tree: treeObj, depth: d });
      total_trees++;

      
      if (d > largestDepth || (d === largestDepth && (largest_tree_root === null || root < largest_tree_root))) {
        largestDepth = d;
        largest_tree_root = root;
      }
    }
  }

  
  hierarchies.sort((a, b) => {
    if (a.has_cycle && !b.has_cycle) return 1;
    if (!a.has_cycle && b.has_cycle) return -1;
    return a.root.localeCompare(b.root);
  });

  const summary = {
    total_trees,
    total_cycles,
    largest_tree_root: largest_tree_root || (hierarchies[0]?.root ?? null),
  };

  return { invalid_entries, duplicate_edges, hierarchies, summary };
}


app.post("/bfhl", (req, res) => {
  const { data } = req.body || {};

  if (!Array.isArray(data)) {
    return res.status(400).json({ error: 'Request body must contain a "data" array.' });
  }

  const { invalid_entries, duplicate_edges, hierarchies, summary } = processData(data);

  res.json({
    user_id: USER_ID,
    email_id: EMAIL_ID,
    college_roll_number: COLLEGE_ROLL_NUMBER,
    hierarchies,
    invalid_entries,
    duplicate_edges,
    summary,
  });
});


const PORT = 3000;
app.listen(PORT, () => console.log(`API running on http://localhost:${PORT}`));

module.exports = app;
