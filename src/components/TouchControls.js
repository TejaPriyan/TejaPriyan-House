import { useRef, useCallback, useEffect } from 'react'
import { useThree } from '@react-three/fiber'
import { useStore } from '../store'

const isBlocked = () => {
  const { started, modal, journalOpen } = useStore.getState()
  return !started || !!modal || !!journalOpen
}

const getMidX = (target) => {
  const rect = target?.getBoundingClientRect?.()
  return rect && rect.width > 0 ? rect.left + rect.width * 0.5 : window.innerWidth * 0.5
}

const matchLeft = (c, midX) => c.clientX < midX
const matchRight = (c, midX) => c.clientX >= midX
const startJoystick = (t) => ({ id: t.identifier, sx: t.clientX, sy: t.clientY })
const startLook = (t) => ({ id: t.identifier, lx: t.clientX, ly: t.clientY })

function useCanvasTouch({ matchTouch, onStart, onMove, onReset }) {
  const gl = useThree((s) => s.gl)
  const ongoingRef = useRef(null)
  const blocked = useStore((s) => !s.started || !!s.modal || !!s.journalOpen)

  useEffect(() => {
    if (blocked) {
      ongoingRef.current = null
      onReset?.()
    }
  }, [blocked, onReset])

  const handleStart = useCallback((e) => {
    if (isBlocked() || ongoingRef.current) return
    const midX = getMidX(e.currentTarget)
    const t = Array.from(e.changedTouches).find((c) => matchTouch(c, midX))
    if (t) ongoingRef.current = onStart(t)
  }, [matchTouch, onStart])

  const handleMove = useCallback((e) => {
    if (!ongoingRef.current) return
    if (isBlocked()) {
      ongoingRef.current = null
      onReset?.()
      return
    }
    const t = Array.from(e.changedTouches).find((c) => c.identifier === ongoingRef.current.id)
    if (!t) return
    if (e.cancelable) e.preventDefault()
    onMove(t, ongoingRef.current)
  }, [onMove, onReset])

  const handleEnd = useCallback((e) => {
    if (!ongoingRef.current) return
    const t = Array.from(e.changedTouches).find((c) => c.identifier === ongoingRef.current.id)
    if (t) {
      ongoingRef.current = null
      onReset?.()
    }
  }, [onReset])

  useEffect(() => {
    const el = gl?.domElement ?? document.querySelector('canvas')
    if (!el) return
    const opts = { passive: false }
    el.addEventListener('touchstart', handleStart, opts)
    el.addEventListener('touchmove', handleMove, opts)
    el.addEventListener('touchend', handleEnd)
    el.addEventListener('touchcancel', handleEnd)
    return () => {
      el.removeEventListener('touchstart', handleStart)
      el.removeEventListener('touchmove', handleMove)
      el.removeEventListener('touchend', handleEnd)
      el.removeEventListener('touchcancel', handleEnd)
    }
  }, [gl, handleStart, handleMove, handleEnd])
}

/**
 * Virtual joystick for mobile touch controls.
 * Updates stRef.current.touchDx / touchDz in [-1, 1] range.
 */
export function useTouch(stRef) {
  const onMove = useCallback((t, active) => {
    const dx = (t.clientX - active.sx) / 60
    const dy = (t.clientY - active.sy) / 60
    stRef.current.touchDx = Math.max(-1, Math.min(1, dx))
    stRef.current.touchDz = Math.max(-1, Math.min(1, dy))
  }, [stRef])

  const onReset = useCallback(() => {
    stRef.current.touchDx = 0
    stRef.current.touchDz = 0
  }, [stRef])

  useCanvasTouch({ matchTouch: matchLeft, onStart: startJoystick, onMove, onReset })
}

/**
 * Touch look: right-half canvas touch drags control camera yaw/pitch.
 */
export function useTouchLook(stRef) {
  const onMove = useCallback((t, active) => {
    const dx = t.clientX - active.lx
    const dy = t.clientY - active.ly
    stRef.current.ty -= dx * 0.004
    stRef.current.tp = Math.max(-1.2, Math.min(1.2, stRef.current.tp - dy * 0.004))
    active.lx = t.clientX
    active.ly = t.clientY
  }, [stRef])

  useCanvasTouch({ matchTouch: matchRight, onStart: startLook, onMove })
}
