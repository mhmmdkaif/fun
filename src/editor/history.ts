// Simple, framework-agnostic undo/redo history stack. Stores snapshots of
// the grid (Int16Array) rather than diffs -- grids are small (max 128x128
// = 16,384 int16 cells = 32KB) so this is cheap and much simpler/safer
// than diff-based undo.

const MAX_HISTORY = 50

export class HistoryStack<T> {
  private past: T[] = []
  private future: T[] = []
  private current: T

  constructor(initial: T) {
    this.current = initial
  }

  get value(): T {
    return this.current
  }

  get canUndo(): boolean {
    return this.past.length > 0
  }

  get canRedo(): boolean {
    return this.future.length > 0
  }

  /** Pushes a new state onto history and clears the redo stack. */
  push(next: T): void {
    this.past.push(this.current)
    if (this.past.length > MAX_HISTORY) this.past.shift()
    this.current = next
    this.future = []
  }

  undo(): T {
    if (this.past.length === 0) return this.current
    this.future.unshift(this.current)
    this.current = this.past.pop() as T
    return this.current
  }

  redo(): T {
    if (this.future.length === 0) return this.current
    this.past.push(this.current)
    this.current = this.future.shift() as T
    return this.current
  }
}
