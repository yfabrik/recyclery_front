import { minutesToTime } from "@recyclerie/api/domain/timeRange";
import { useRef, type RefObject } from "react";
import { updateTimeRange } from "../../services/api/tasks";
import type { LocalRange } from "./taskAssignment/geometry";
import { useRevertingWriteQueue } from "./useRevertingWriteQueue";

interface UseRangeWritesOptions<R extends LocalRange> {
  /** The dialog's local Time ranges, current as soon as `setRanges` returns. */
  rangesRef: RefObject<R[]>;
  setRanges: (update: (previous: R[]) => R[]) => void;
  /** See `useRevertingWriteQueue`. */
  revertToServer: () => Promise<void>;
  /** The Task and Employee a Time range belongs to. */
  ownerOf: (range: R) => { taskId: number; employeeId: number };
}

/**
 * The writes of the dialogs that edit Time ranges: `useRevertingWriteQueue`, plus moving a
 * range with its slider, where the screen follows every position and only the one where
 * the slider is released is saved.
 */
export function useRangeWrites<R extends LocalRange>({
  rangesRef,
  setRanges,
  revertToServer,
  ownerOf,
}: UseRangeWritesOptions<R>) {
  const { writeQueue, runWrite, hasChangesRef } = useRevertingWriteQueue(revertToServer);
  /** Keys of ranges moved since their position was last saved. */
  const movedRef = useRef<Set<string>>(new Set());

  const findRange = (key: string) => rangesRef.current.find((range) => range.key === key);

  /** Moves a Time range on screen; `commitRange` saves it. */
  const updateRange = ({ key }: Pick<R, "key">, start: number, end: number) => {
    const current = findRange(key);
    if (!current || (current.start === start && current.end === end)) return;
    hasChangesRef.current = true;
    movedRef.current.add(key);
    setRanges((previous) => previous.map((range) => (range.key === key ? { ...range, start, end } : range)));
  };

  /** Saves where a moved Time range now is: to call when its slider is released. */
  const commitRange = ({ key }: Pick<R, "key">) => {
    if (!movedRef.current.delete(key)) return;
    const committed = findRange(key);
    if (!committed) return;
    const position = { start_time: minutesToTime(committed.start), end_time: minutesToTime(committed.end) };
    writeQueue.enqueueLatest(key, () => {
      // Read at send time: the id may only have arrived since the commit. A range created
      // before this commit has it by now, since its create was queued first.
      const current = findRange(key);
      if (!current || current.id == null) return Promise.resolve();
      const { id } = current;
      const { taskId, employeeId } = ownerOf(current);
      return runWrite(
        () => updateTimeRange(taskId, employeeId, id, position),
        "Erreur lors de la modification de la plage horaire",
      );
    });
  };

  return { writeQueue, runWrite, hasChangesRef, updateRange, commitRange };
}
