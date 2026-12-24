export type TreeNode<T> = T & { children: TreeNode<T>[] };

type Item = { id: string };

/** Nests a flat list. Items whose parent isn't in the list become roots. */
export function buildTree<T extends Item>(
  items: T[],
  parentOf: (item: T) => string | null
): TreeNode<T>[] {
  const nodes = new Map<string, TreeNode<T>>(
    items.map((item) => [item.id, { ...item, children: [] }])
  );
  const roots: TreeNode<T>[] = [];
  for (const item of items) {
    const node = nodes.get(item.id)!;
    const parent = nodes.get(parentOf(item) ?? "");
    (parent ? parent.children : roots).push(node);
  }
  return roots;
}

/** The item and its ancestors, from the top down. */
export function pathTo<T extends Item>(
  items: Map<string, T>,
  id: string | null,
  parentOf: (item: T) => string | null
): T[] {
  const path: T[] = [];
  const seen = new Set<string>();
  for (let item = items.get(id ?? ""); item && !seen.has(item.id); ) {
    seen.add(item.id);
    path.unshift(item);
    item = items.get(parentOf(item) ?? "");
  }
  return path;
}

/** The item's own id and the ids of everything below it. */
export function withDescendants<T extends Item>(
  items: T[],
  id: string,
  parentOf: (item: T) => string | null
): Set<string> {
  const found = new Set([id]);
  for (let size = 0; size !== found.size; ) {
    size = found.size;
    for (const item of items) {
      if (found.has(parentOf(item) ?? "")) found.add(item.id);
    }
  }
  return found;
}
