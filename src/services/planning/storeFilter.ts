/**
 * The Tasks of the selected Stores; every Task when no Store is selected. A Task with no
 * Store is left out as soon as a Store is selected.
 */
export function tasksInStores<T extends { store_id: number | null }>(
  tasks: readonly T[],
  storeIds: readonly number[],
): T[] {
  if (storeIds.length === 0) return [...tasks];
  const selected = new Set(storeIds);
  return tasks.filter((task) => task.store_id !== null && selected.has(task.store_id));
}
