import type { DiagramNode } from "./schema";

export function expandGroups(nodes: readonly DiagramNode[], ids: Iterable<string>): Set<string> {
  const selected = new Set(ids);
  const groups = new Set(nodes.filter((node) => selected.has(node.id) && node.groupId).map((node) => node.groupId));
  for (const node of nodes) {
    if (node.groupId && groups.has(node.groupId)) selected.add(node.id);
  }
  return selected;
}

export function clearSmallGroups(nodes: DiagramNode[]): DiagramNode[] {
  const counts = new Map<string, number>();
  for (const { groupId } of nodes) {
    if (groupId) counts.set(groupId, (counts.get(groupId) ?? 0) + 1);
  }
  return nodes.map((node) => node.groupId && counts.get(node.groupId) === 1 ? { ...node, groupId: undefined } : node);
}
