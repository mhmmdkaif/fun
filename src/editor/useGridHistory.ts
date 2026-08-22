import { useCallback, useReducer } from 'react'
import type { PixelGrid } from '../processing/types'

interface HistoryState {
  past: PixelGrid[]
  present: PixelGrid
  future: PixelGrid[]
}

type Action =
  | { type: 'push'; grid: PixelGrid }
  | { type: 'replace'; grid: PixelGrid } // regenerate: replaces present without touching undo stack semantics of "edit"
  | { type: 'undo' }
  | { type: 'redo' }

const MAX_HISTORY = 50

function reducer(state: HistoryState, action: Action): HistoryState {
  switch (action.type) {
    case 'push': {
      const past = [...state.past, state.present].slice(-MAX_HISTORY)
      return { past, present: action.grid, future: [] }
    }
    case 'replace': {
      // Used when regenerating from source (resolution/adjustments/color count
      // change) -- treated as a fresh baseline, clearing history since the
      // old undo states reference a different resolution/palette shape.
      return { past: [], present: action.grid, future: [] }
    }
    case 'undo': {
      if (state.past.length === 0) return state
      const previous = state.past[state.past.length - 1]
      return {
        past: state.past.slice(0, -1),
        present: previous,
        future: [state.present, ...state.future],
      }
    }
    case 'redo': {
      if (state.future.length === 0) return state
      const [next, ...rest] = state.future
      return { past: [...state.past, state.present], present: next, future: rest }
    }
  }
}

export function useGridHistory(initial: PixelGrid) {
  const [state, dispatch] = useReducer(reducer, { past: [], present: initial, future: [] })

  const push = useCallback((grid: PixelGrid) => dispatch({ type: 'push', grid }), [])
  const replace = useCallback((grid: PixelGrid) => dispatch({ type: 'replace', grid }), [])
  const undo = useCallback(() => dispatch({ type: 'undo' }), [])
  const redo = useCallback(() => dispatch({ type: 'redo' }), [])

  return {
    grid: state.present,
    push,
    replace,
    undo,
    redo,
    canUndo: state.past.length > 0,
    canRedo: state.future.length > 0,
  }
}
