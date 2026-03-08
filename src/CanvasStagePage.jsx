import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Canvas, Rect, Line, FabricText, Group, Path, Textbox } from 'fabric'

const W = 400
const H = 560
const K_TEMPLATE = '__template'
const K_HINT = '__hint'
const K_SCENE = '__scene'
const GRID_MIN_PANEL_WIDTH = 100
const GRID_GUTTER_WIDTH = 4
const GRID_DEFAULT_PANEL_WIDTH = 400
const GRID_DEFAULT_PANEL_HEIGHT = 250
const HISTORY_LIMIT = 100
const MOOD_TRACKS = {
  happy: '/audio/happy.mp3',
  adventure: '/audio/adventure.mp3',
  calm: '/audio/calm.mp3',
  suspense: '/audio/suspense.mp3',
  sad: '/audio/sad.mp3',
}
const MOOD_BADGE_COLORS = {
  happy: 'bg-[#FFF59D]',
  adventure: 'bg-[#FFCC80]',
  calm: 'bg-[#B3E5FC]',
  suspense: 'bg-[#CE93D8]',
  sad: 'bg-[#90CAF9]',
}
const MOOD_EMOJI_BUCKETS = {
  adventure: ['🦸‍♀️', '🦸‍♂️', '🧙‍♀️', '🧙‍♂️', '🦄', '🐉', '🚀', '🏹', '⚽', '🎯', '🪁'],
  happy: ['👶', '🧒', '👧', '👦', '🐶', '🐱', '🐹', '🐰', '🐥', '🌈', '🍎', '🍕', '🍔', '🧁', '🎨', '🌻'],
  calm: ['👵', '👴', '🐨', '🐢', '🐌', '🦋', '🐋', '🌙', '☁️', '🌳', '🌸', '📖', '🧸'],
  suspense: ['🕷️', '🦂', '🐍', '🦉', '👻', '🧛', '🧪', '🏚️', '🔦'],
}
const makeGridPanel = () => ({
  uniqueId: typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : `grid-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
  width: GRID_DEFAULT_PANEL_WIDTH,
  height: GRID_DEFAULT_PANEL_HEIGHT,
})
const GRID_LAYOUT_INITIAL = [
  makeGridPanel(),
  makeGridPanel(),
  makeGridPanel(),
  makeGridPanel(),
  makeGridPanel(),
]

const TABS = { characters: '🙂', animals: '🐾', objects: '⭐', scenes: '🖼️' }
const COLORS = [
  '#8C510A', '#BF812D', '#DFC27D', '#F6E8C3', '#C7EAE5', '#80CDC1', '#35978F', '#01665E',
  '#C51B7D', '#DE77AE', '#F1B6DA', '#FDE0EF', '#E6F5D0', '#B8E186', '#7FBC41', '#4D9221',
  '#762A83', '#9970AB', '#C2A5CF', '#E7D4E8', '#D9F0D3', '#A6DBA0', '#5AAE61', '#1B7837',
  '#B35806', '#E08214', '#FDB863', '#FEE0B6', '#D8DAEB', '#B2ABD2', '#8073AC', '#542788',
  '#B2182B', '#D6604D', '#F4A582', '#FDDBC7', '#D1E5F0', '#92C5DE', '#4393C3', '#2166AC',
  '#B2182B', '#D6604D', '#F4A582', '#FDDBC7', '#E0E0E0', '#BABABA', '#878787', '#4D4D4D',
  '#D73027', '#F46D43', '#FDAE61', '#FEE090', '#E0F3F8', '#ABD9E9', '#74ADD1', '#4575B4',
  '#D73027', '#F46D43', '#FDAE61', '#FEE08B', '#D9EF8B', '#A6D96A', '#66BD63', '#1A9850',
  '#D53E4F', '#F46D43', '#FDAE61', '#FEE08B', '#E6F598', '#ABDDA4', '#66C2A5', '#3288BD',
]

const DATA = {
  characters: [
    '👶', '🧒', '👧', '👦', '👩', '👨', '👵', '👴', '👩‍🦱', '👨‍🦱',
    '👩‍🦰', '👨‍🦰', '👩‍🦳', '👨‍🦳', '👩‍🦲', '👨‍🦲', '👩‍⚕️', '👨‍⚕️', '👩‍🎓', '👨‍🎓',
    '👩‍🏫', '👨‍🏫', '👩‍⚖️', '👨‍⚖️', '👩‍🌾', '👨‍🌾', '👩‍🍳', '👨‍🍳', '👩‍🔧', '👨‍🔧',
    '👩‍🚀', '👨‍🚀', '🧙‍♀️', '🧙‍♂️', '🦸‍♀️', '🦸‍♂️', '🧚‍♀️', '🧚‍♂️', '👸', '🤴',
  ],
  animals: [
    '🐶', '🐱', '🐭', '🐹', '🐰', '🦊', '🐻', '🐼', '🐨', '🐯',
    '🦁', '🐮', '🐷', '🐸', '🐵', '🐔', '🐧', '🐦', '🐤', '🦆',
    '🦅', '🦉', '🐴', '🦄', '🐝', '🐛', '🦋', '🐌', '🐞', '🐜',
    '🦗', '🕷️', '🦂', '🐢', '🐍', '🦎', '🐙', '🦑', '🦐', '🐋',
  ],
  objects: [
    '📚', '✏️', '📝', '📖', '📕', '🎒', '🖍️', '✂️', '📌', '📎',
    '🧸', '🪀', '🪁', '⚽', '🏀', '🎾', '🎳', '🎯', '🪅', '🎨',
    '🍎', '🍕', '🍔', '🍟', '🌭', '🍿', '🧁', '🍩', '🍪', '🍫',
    '🌳', '🌻', '🌸', '🌺', '⭐', '🌈', '☀️', '🌙', '🏠', '🚗',
  ],
  scenes: COLORS.map((fill, i) => ({ id: `scene-${i + 1}`, fill })),
}

const makeId = () => `canvas-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`

const GridPanel = memo(function GridPanel({
  panel,
  isActive,
  setBoxRef,
  onActivate,
  onDelete,
  onDragOver,
  onDrop,
}) {
  return (
    <div
      ref={(node) => setBoxRef(panel.uniqueId, node)}
      onClick={() => onActivate(panel.uniqueId)}
      onDragOver={onDragOver}
      onDrop={onDrop}
      className={isActive
        ? 'canvas-container-wrapper relative overflow-hidden rounded-[20px] border-[6px] border-black bg-white shadow-[0_20px_38px_rgba(0,0,0,0.22)]'
        : 'canvas-container-wrapper relative overflow-hidden rounded-[20px] border-[4px] border-black bg-white shadow-[0_15px_30px_rgba(0,0,0,0.1)]'}
      data-canvas-id={panel.uniqueId}
      style={{ width: panel.width, height: panel.height }}
    >
      {isActive && (
        <div className="pointer-events-none absolute inset-0 z-10">
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); onDelete(panel.uniqueId) }}
            className="pointer-events-auto absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full border-[3px] border-black bg-white text-xs font-black"
          >
            X
          </button>
        </div>
      )}
    </div>
  )
})

export default function CanvasStagePage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const pagesParam = searchParams.get('pages') || '1'
  const isGridMode = pagesParam === 'grid'
  const unlimited = pagesParam === 'unlimited'
  const count = useMemo(() => {
    if (unlimited) return 1
    const n = Number.parseInt(pagesParam, 10)
    return [1, 2, 3].includes(n) ? n : 1
  }, [pagesParam, unlimited])

  const [activeTab, setActiveTab] = useState('characters')
  const [ids, setIds] = useState(() => Array.from({ length: count }, (_, i) => `canvas-${i + 1}`))
  const [activeCanvasIndex, setActiveCanvasIndex] = useState(0)
  const [gridPanels, setGridPanels] = useState(() => GRID_LAYOUT_INITIAL)
  const [activeId, setActiveId] = useState('0')
  const [resizingPair, setResizingPair] = useState(null)
  const [currentMood, setCurrentMood] = useState(null)
  const [isAnalyzing, setIsAnalyzing] = useState(false)

  const boxes = useRef({})
  const fabricInstances = useRef({})
  const activeIndex = useRef(0)
  const dragPayloadRef = useRef('')
  const gridRowRefs = useRef({})
  const audioRef = useRef(new Audio())

  const serializeCanvas = useCallback((canvas) => JSON.stringify(
    canvas.toDatalessJSON([K_TEMPLATE, K_HINT, K_SCENE]),
  ), [])

  const pushCanvasHistory = useCallback((canvas) => {
    if (!canvas || canvas.__historyRestoring) return
    const snapshot = serializeCanvas(canvas)
    const undoStack = canvas.__undoStack || []
    const lastSnapshot = undoStack[undoStack.length - 1]
    if (lastSnapshot === snapshot) return
    undoStack.push(snapshot)
    if (undoStack.length > HISTORY_LIMIT) undoStack.shift()
    canvas.__undoStack = undoStack
    canvas.__redoStack = []
  }, [serializeCanvas])

  useEffect(() => {
    if (unlimited) {
      setIds((prev) => (prev.length ? prev : [makeId()]))
      return
    }
    setIds(Array.from({ length: count }, (_, i) => `canvas-${i + 1}`))
  }, [count, unlimited])

  const renderTemplate = useCallback((c) => {
    const width = c.getWidth()
    const height = c.getHeight()
    c.getObjects().filter((o) => o[K_TEMPLATE]).forEach((o) => c.remove(o))
    const rect = new Rect({ left: width / 2 - 70, top: height / 2 - 24, width: 140, height: 48, fill: 'transparent', stroke: '#bbb', strokeWidth: 1, strokeDashArray: [8, 4], selectable: false, evented: false })
    const text = new FabricText('Drag here', { left: width / 2 - 32, top: height / 2 - 8, fontSize: 14, fill: '#999', selectable: false, evented: false })
    const h = new Line([0, height / 2, width, height / 2], { stroke: '#ddd', strokeWidth: 1, selectable: false, evented: false })
    const v = new Line([width / 2, 0, width / 2, height], { stroke: '#ddd', strokeWidth: 1, selectable: false, evented: false })
    const g = new Group([h, v, rect, text], { selectable: false, evented: false })
    g[K_TEMPLATE] = true
    g[K_HINT] = true
    c.add(g)
    c.sendObjectToBack(g)
    c.requestRenderAll()
  }, [])

  const applyPayload = useCallback((canvasKey, payload, x, y) => {
    const c = fabricInstances.current[canvasKey]
    if (!c) return
    const hint = c.getObjects().find((o) => o[K_HINT])
    if (hint) c.remove(hint)
    if (payload.startsWith('scene:')) {
      const scene = DATA.scenes.find((s) => s.id === payload.replace('scene:', ''))
      if (!scene) return
      c.getObjects().filter((o) => o[K_SCENE]).forEach((o) => c.remove(o))
      const bg = new Rect({ left: 0, top: 0, originX: 'left', originY: 'top', width: c.getWidth(), height: c.getHeight(), fill: scene.fill, selectable: false, evented: false })
      bg[K_SCENE] = true
      c.add(bg)
      c.sendObjectToBack(bg)
      c.requestRenderAll()
      return
    }
    const t = new FabricText(payload, { left: x, top: y, fontSize: 48, originX: 'center', originY: 'center', selectable: true, evented: true, hasControls: true, transparentCorners: false, cornerColor: '#B4D4F8', cornerStrokeColor: '#000', cornerSize: 10 })
    c.add(t)
    c.setActiveObject(t)
    c.requestRenderAll()
  }, [])

  const handleCanvasDrop = useCallback((e) => {
    e.preventDefault()
    const droppedId = e.currentTarget.getAttribute('data-canvas-id') || e.currentTarget.getAttribute('data-index') || `${activeIndex.current}`
    console.log('Dropping on canvas ID:', droppedId)
    const canvas = fabricInstances.current[droppedId]
    const box = boxes.current[droppedId] || e.currentTarget
    if (!canvas || !box) return

    activeIndex.current = droppedId
    setActiveId(droppedId)
    const numericKey = Number.parseInt(droppedId, 10)
    if (!Number.isNaN(numericKey)) setActiveCanvasIndex(numericKey)
    const payload = e.dataTransfer?.getData('text/plain') || e.dataTransfer?.getData('text') || dragPayloadRef.current
    if (!payload) return

    const rect = box.getBoundingClientRect()
    const x = Math.max(0, Math.min(rect.width, e.clientX - rect.left))
    const y = Math.max(0, Math.min(rect.height, e.clientY - rect.top))
    applyPayload(droppedId, payload, x, y)
    dragPayloadRef.current = ''
  }, [applyPayload, fabricInstances])

  const handleCanvasDragOver = useCallback((e) => {
    e.preventDefault()
    if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy'
  }, [])

  useEffect(() => {
    if (!isGridMode || !resizingPair) return

    const onMove = (e) => {
      const rowNode = gridRowRefs.current[resizingPair.rowKey]
      if (!rowNode) return
      const rect = rowNode.getBoundingClientRect()
      const total = Math.max(
        GRID_MIN_PANEL_WIDTH * 2,
        resizingPair.initialLeft + resizingPair.initialRight,
      )
      const x = e.clientX - rect.left - GRID_GUTTER_WIDTH / 2
      const left = Math.max(GRID_MIN_PANEL_WIDTH, Math.min(total - GRID_MIN_PANEL_WIDTH, x))
      const right = total - left

      setGridPanels((prev) => prev.map((panel) => {
        if (panel.uniqueId === resizingPair.leftId) return { ...panel, width: left }
        if (panel.uniqueId === resizingPair.rightId) return { ...panel, width: right }
        return panel
      }))
    }

    const onUp = () => setResizingPair(null)

    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
    return () => {
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
    }
  }, [isGridMode, resizingPair])

  useEffect(() => {
    const canvasKeys = isGridMode ? gridPanels.map((panel) => panel.uniqueId) : ids.map((_, index) => String(index))

    canvasKeys.forEach((key, index) => {
      const node = boxes.current[key]
      if (!node) return
      if (fabricInstances.current[key]) return

      node.innerHTML = ''
      const el = document.createElement('canvas')
      node.appendChild(el)
      const panel = isGridMode ? gridPanels.find((item) => item.uniqueId === key) : null
      const canvasWidth = panel?.width || W
      const canvasHeight = panel?.height || H
      const c = new Canvas(el, { width: canvasWidth, height: canvasHeight, selection: true, interactive: true })
      fabricInstances.current[key] = c
      c.on('mouse:down', () => {
        activeIndex.current = key
        setActiveId(key)
        if (!isGridMode) setActiveCanvasIndex(index)
      })
      renderTemplate(c)
      const onHistoryChange = () => pushCanvasHistory(c)
      c.on('object:added', onHistoryChange)
      c.on('object:removed', onHistoryChange)
      c.on('object:modified', onHistoryChange)
      c.on('text:changed', onHistoryChange)
      c.__undoStack = []
      c.__redoStack = []
      c.__historyRestoring = false
      pushCanvasHistory(c)
    })

    if (canvasKeys.length && !fabricInstances.current[activeIndex.current]) {
      activeIndex.current = canvasKeys[0]
      setActiveId(canvasKeys[0])
      if (!isGridMode) setActiveCanvasIndex(0)
    }
  }, [gridPanels, ids, isGridMode, pushCanvasHistory, renderTemplate])

  useEffect(() => {
    if (!isGridMode) return
    gridPanels.forEach((panel) => {
      const canvas = fabricInstances.current[panel.uniqueId]
      if (!canvas) return
      const widthChanged = canvas.getWidth() !== panel.width
      const heightChanged = canvas.getHeight() !== panel.height
      if (!widthChanged && !heightChanged) return
      canvas.setDimensions({ width: panel.width, height: panel.height })
      renderTemplate(canvas)
      canvas.requestRenderAll()
    })
  }, [gridPanels, isGridMode, renderTemplate])

  useEffect(() => {
    return () => {
      audioRef.current.pause()
      Object.values(fabricInstances.current).forEach((instance) => instance?.dispose())
      fabricInstances.current = {}
    }
  }, [audioRef])

  const setBoxRef = useCallback((canvasKey, node) => {
    if (!node) {
      delete boxes.current[canvasKey]
      return
    }
    boxes.current[canvasKey] = node
  }, [])

  useEffect(() => {
    if (!isGridMode) return
    const validIds = new Set(gridPanels.map((panel) => panel.uniqueId))
    Object.keys(fabricInstances.current).forEach((key) => {
      if (validIds.has(key)) return
      fabricInstances.current[key]?.dispose()
      delete fabricInstances.current[key]
      delete boxes.current[key]
    })

    if (!validIds.has(activeId)) {
      const fallback = gridPanels[0]?.uniqueId || '0'
      activeIndex.current = fallback
      setActiveId(fallback)
    }
  }, [activeId, gridPanels, isGridMode])

  const gridRows = useMemo(() => {
    const rows = []
    for (let i = 0; i < gridPanels.length; i += 2) rows.push(gridPanels.slice(i, i + 2))
    return rows
  }, [gridPanels])

  const deleteGridPanel = useCallback((panelId) => {
    setGridPanels((prev) => prev.filter((panel) => panel.uniqueId !== panelId))
  }, [])

  const addGridPanel = useCallback(() => {
    setGridPanels((prev) => [...prev, makeGridPanel()])
  }, [])
  const moodLabel = currentMood
    ? `${currentMood.charAt(0).toUpperCase()}${currentMood.slice(1)}`
    : ''

  const currentCanvas = useCallback(() => {
    const fallback = isGridMode ? gridPanels[0]?.uniqueId : '0'
    const key = `${activeIndex.current}`
    return fabricInstances.current[key] || fabricInstances.current[fallback] || null
  }, [gridPanels, isGridMode])
  const applySceneToCurrentCanvas = useCallback((sceneId) => {
    const fallback = isGridMode ? gridPanels[0]?.uniqueId : '0'
    const key = `${activeIndex.current || fallback}`
    applyPayload(key, `scene:${sceneId}`, W / 2, H / 2)
  }, [applyPayload, gridPanels, isGridMode])
  const getStoryMetadata = useCallback(() => {
    const collected = []

    Object.values(fabricInstances.current).forEach((canvas) => {
      if (!canvas) return
      canvas.getObjects().forEach((obj) => {
        const isTextObject = obj instanceof Textbox || obj instanceof FabricText
        if (isTextObject && typeof obj.text === 'string' && obj.text.trim()) {
          collected.push(obj.text.trim())
          return
        }

        const isSceneRect = obj[K_SCENE] && obj.type === 'rect'
        if (isSceneRect && typeof obj.fill === 'string' && obj.fill.trim()) {
          collected.push(`scene:${obj.fill}`)
        }
      })
    })

    return collected.join(' | ')
  }, [])
  const playMoodMusic = useCallback((mood) => {
    const trackUrl = MOOD_TRACKS[mood]
    if (!trackUrl) return

    audioRef.current.pause()
    audioRef.current.src = trackUrl
    audioRef.current.loop = true
    audioRef.current.play()
    setCurrentMood(mood)
  }, [audioRef, setCurrentMood])
  const stopMoodMusic = useCallback(() => {
    audioRef.current.pause()
    setCurrentMood(null)
  }, [audioRef, setCurrentMood])
  const handleGenerateMusic = useCallback(async () => {
    setIsAnalyzing(true)
    try {
      const scores = {
        happy: 0,
        adventure: 0,
        calm: 0,
        suspense: 0,
        sad: 0,
      }
      let hasSadSpeech = false
      let hasKeywordMatch = false
      let meaningfulObjectCount = 0
      let hasLargeCanvas = false

      const getLuminance = (hexColor) => {
        if (typeof hexColor !== 'string') return 255
        const hex = hexColor.replace('#', '')
        if (!/^[0-9a-fA-F]{6}$/.test(hex)) return 255
        const r = Number.parseInt(hex.slice(0, 2), 16)
        const g = Number.parseInt(hex.slice(2, 4), 16)
        const b = Number.parseInt(hex.slice(4, 6), 16)
        return 0.2126 * r + 0.7152 * g + 0.0722 * b
      }

      Object.values(fabricInstances.current).forEach((canvas) => {
        if (!canvas) return
        if (canvas.getWidth() * canvas.getHeight() >= W * H) hasLargeCanvas = true

        canvas.getObjects().forEach((obj) => {
          if (obj[K_TEMPLATE] || obj[K_HINT] || obj.bubbleBackground || obj.bubbleTail) return
          meaningfulObjectCount += 1

          const isTextObject = obj instanceof Textbox || obj instanceof FabricText
          if (isTextObject && typeof obj.text === 'string' && obj.text.trim()) {
            const text = obj.text.trim()
            const lower = text.toLowerCase()
            if (lower.includes('sad')) hasSadSpeech = true

            Object.entries(MOOD_EMOJI_BUCKETS).forEach(([mood, emojis]) => {
              emojis.forEach((emoji) => {
                if (text.includes(emoji)) {
                  scores[mood] += 1
                  hasKeywordMatch = true
                }
              })
            })

            if (lower.includes('scary')) {
              scores.suspense += 1
              hasKeywordMatch = true
            }
            if (lower.includes('fast')) {
              scores.adventure += 1
              hasKeywordMatch = true
            }
            if (lower.includes('sleepy')) {
              scores.calm += 1
              hasKeywordMatch = true
            }
            return
          }

          const isSceneRect = obj[K_SCENE] && obj.type === 'rect' && typeof obj.fill === 'string'
          if (isSceneRect && getLuminance(obj.fill) < 95) {
            scores.suspense += 1
            hasKeywordMatch = true
          }
        })
      })

      let selectedMood = 'happy'
      if (hasSadSpeech) {
        selectedMood = 'sad'
      } else if (hasLargeCanvas && meaningfulObjectCount > 0 && meaningfulObjectCount <= 2) {
        selectedMood = 'sad'
      } else {
        const topScore = Math.max(...Object.values(scores))
        if (topScore > 0) {
          const winners = Object.entries(scores).filter(([, score]) => score === topScore)
          selectedMood = winners.length === 1 ? winners[0][0] : 'happy'
        } else if (!hasKeywordMatch || meaningfulObjectCount === 0) {
          selectedMood = 'happy'
        }
      }

      playMoodMusic(selectedMood)
      setCurrentMood(selectedMood)
    } catch (error) {
      console.error('Music generation failed, using fallback mood:', error)
      playMoodMusic('happy')
      setCurrentMood('happy')
    } finally {
      setIsAnalyzing(false)
    }
  }, [playMoodMusic, setCurrentMood, setIsAnalyzing])
  const undo = useCallback(async () => {
    const c = currentCanvas(); if (!c) return
    const undoStack = c.__undoStack || []
    if (undoStack.length <= 1) return
    const currentSnapshot = undoStack.pop()
    c.__undoStack = undoStack
    c.__redoStack = [...(c.__redoStack || []), currentSnapshot]
    const previousSnapshot = undoStack[undoStack.length - 1]
    if (!previousSnapshot) return
    c.__historyRestoring = true
    await c.loadFromJSON(JSON.parse(previousSnapshot))
    c.__historyRestoring = false
    c.discardActiveObject()
    c.requestRenderAll()
  }, [currentCanvas])
  const redo = useCallback(async () => {
    const c = currentCanvas(); if (!c) return
    const redoStack = c.__redoStack || []
    if (!redoStack.length) return
    const nextSnapshot = redoStack.pop()
    c.__redoStack = redoStack
    c.__undoStack = [...(c.__undoStack || []), nextSnapshot]
    c.__historyRestoring = true
    await c.loadFromJSON(JSON.parse(nextSnapshot))
    c.__historyRestoring = false
    c.discardActiveObject()
    c.requestRenderAll()
  }, [currentCanvas])
  const clearAll = useCallback(() => {
    const c = currentCanvas(); if (!c) return
    c.getObjects().filter((o) => !o[K_TEMPLATE]).forEach((o) => c.remove(o))
    renderTemplate(c)
  }, [currentCanvas, renderTemplate])
  const deleteSelected = useCallback(() => {
    const c = currentCanvas(); if (!c) return
    c.getActiveObjects().forEach((o) => {
      if (o[K_TEMPLATE]) return
      if (o.bubbleBackground) c.remove(o.bubbleBackground)
      if (o.bubbleTail) c.remove(o.bubbleTail)
      c.remove(o)
    })
    c.discardActiveObject(); c.requestRenderAll()
  }, [currentCanvas])
  const addSpeech = useCallback(() => {
    const canvas = currentCanvas(); if (!canvas) return
    const baseWidth = 150
    const padding = 20
    const startLeft = canvas.getWidth() / 2
    const startTop = canvas.getHeight() / 2

    const textbox = new Textbox('Say something!', {
      left: startLeft,
      top: startTop,
      width: baseWidth,
      originX: 'center',
      originY: 'center',
      fontSize: 20,
      textAlign: 'center',
      fill: '#333',
      editable: true,
      selectable: true,
      evented: true,
      // Keep words intact (similar to CSS word-break: normal/keep-all).
      splitByGrapheme: false,
      cursorColor: 'black',
    })

    const rect = new Rect({
      left: startLeft,
      top: startTop,
      width: baseWidth + 40,
      height: 80,
      originX: 'center',
      originY: 'center',
      fill: 'white',
      stroke: 'black',
      strokeWidth: 3,
      rx: 20,
      ry: 20,
      selectable: false,
      evented: false,
      hasControls: false,
    })

    const tail = new Path('M 0 0 Q 0 20 -20 40 Q 10 20 20 0 Z', {
      left: startLeft,
      top: startTop + 40,
      originX: 'center',
      originY: 'center',
      fill: 'white',
      stroke: 'black',
      strokeWidth: 3,
      selectable: false,
      evented: false,
      hasControls: false,
    })

    // Link companion objects so delete/cleanup can remove all parts.
    textbox.bubbleBackground = rect
    textbox.bubbleTail = tail

    textbox.on('removed', () => {
      canvas.remove(rect)
      canvas.remove(tail)
    })

    textbox.on('changed', () => {
      // Calculate exact text dimensions including scaling
      const newWidth = textbox.width * textbox.scaleX + padding * 2
      const newHeight = textbox.height * textbox.scaleY + padding * 2

      // Force the background to match
      rect.set({
        width: newWidth,
        height: newHeight,
        left: textbox.left,
        top: textbox.top,
      })

      // Move the tail to the bottom center of the new height
      tail.set({
        left: rect.left - (rect.width * 0.2),
        top: rect.top + (rect.height / 2) - 2,
      })

      canvas.requestRenderAll()
    })

    textbox.on('editing:entered', () => {
      if (textbox.text === 'Say something!') {
        textbox.text = ''
        canvas.renderAll()
      }
    })
    textbox.on('moving', () => {
      const newWidth = textbox.width * textbox.scaleX + padding * 2
      const newHeight = textbox.height * textbox.scaleY + padding * 2
      rect.set({
        width: newWidth,
        height: newHeight,
        left: textbox.left,
        top: textbox.top,
      })
      tail.set({
        left: rect.left - (rect.width * 0.2),
        top: rect.top + (rect.height / 2) - 2,
      })
      canvas.requestRenderAll()
    })
    textbox.on('scaling', () => {
      // Calculate exact text dimensions including scaling
      const newWidth = textbox.width * textbox.scaleX + padding * 2
      const newHeight = textbox.height * textbox.scaleY + padding * 2

      // Force the background to match
      rect.set({
        width: newWidth,
        height: newHeight,
        left: textbox.left,
        top: textbox.top,
      })

      // Move the tail to the bottom center of the new height
      tail.set({
        left: rect.left - (rect.width * 0.2),
        top: rect.top + (rect.height / 2) - 2,
      })

      canvas.requestRenderAll()
    })

    canvas.add(tail)
    canvas.add(rect)
    canvas.add(textbox)
    const initialWidth = textbox.width * textbox.scaleX + padding * 2
    const initialHeight = textbox.height * textbox.scaleY + padding * 2
    rect.set({ width: initialWidth, height: initialHeight, left: textbox.left, top: textbox.top })
    tail.set({
      left: rect.left - (rect.width * 0.2),
      top: rect.top + (rect.height / 2) - 2,
    })
    canvas.setActiveObject(textbox)
    textbox.enterEditing()
    textbox.selectAll()
    canvas.requestRenderAll()
  }, [currentCanvas])
  const save = useCallback(() => {
    const saveKeys = isGridMode ? gridPanels.map((panel) => panel.uniqueId) : ids.map((_, index) => String(index))
    const all = saveKeys.map((key) => fabricInstances.current[key]).filter(Boolean)
    if (!all.length) return
    const now = new Date()
    const formattedDate = now
      .toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' })
      .replace(/,/g, '')
      .replace(/\s+/g, '-')
    const fileNameBase = `comic-${formattedDate}-${Date.now()}`
    all.forEach((c, i) => {
      const a = document.createElement('a')
      a.href = c.toDataURL({ format: 'png', multiplier: 2 })
      a.download = all.length === 1
        ? `${fileNameBase}.png`
        : `${fileNameBase}-page-${i + 1}.png`
      a.click()
    })
  }, [gridPanels, ids, isGridMode])

  const isGridPanelActive = useCallback(
    (panelId) => activeId === panelId || (resizingPair && (resizingPair.leftId === panelId || resizingPair.rightId === panelId)),
    [activeId, resizingPair],
  )

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-[#F7E88B] p-4 sm:p-6">
      <div className="mb-4 flex shrink-0 items-center gap-4">
        <button type="button" onClick={() => navigate('/')} className="flex h-12 w-12 items-center justify-center rounded-full border-[4px] border-black bg-white shadow-[0_8px_0_rgba(0,0,0,1)]">🏠</button>
        <div className="flex h-12 w-12 items-center justify-center rounded-full border-[4px] border-black bg-white shadow-[0_8px_0_rgba(0,0,0,1)]">🎨</div>
        <h1 className="text-3xl font-black tracking-tight text-black">Story Builder</h1>
      </div>

      <div className="mx-auto flex w-full max-w-6xl min-w-0 flex-1 overflow-hidden rounded-[40px] border-[4px] border-black bg-[#E8F5E9] shadow-[0_12px_0_rgba(0,0,0,1)]">
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex items-center gap-3 border-b-[4px] border-black bg-[#F8B4C4] px-6 py-3">
            {[{ i: '↩️', a: undo }, { i: '↪️', a: redo }, { i: '❌', a: clearAll }, { i: '🗑️', a: deleteSelected }, { i: '💬', a: addSpeech }, { i: isAnalyzing ? '✨' : '🎵', a: handleGenerateMusic, label: currentMood ? 'Update Music 🎵' : 'Add Music 🎵', text: isAnalyzing ? 'Analyzing ✨' : (currentMood ? 'Update Music 🎵' : 'Add Music 🎵'), bg: 'bg-[#D1C4E9]' }, { i: '⬇️', a: save }].map((b, idx) => (
              <button key={idx} type="button" onClick={b.a} title={b.label || ''} aria-label={b.label || ''} className={`flex h-12 ${b.text ? 'px-4 w-auto' : 'w-12'} items-center justify-center rounded-2xl border-[4px] border-black ${b.bg || 'bg-[#B4D4F8]'} shadow-[0_4px_0_rgba(0,0,0,1)] transition-all hover:translate-y-1 hover:shadow-none active:scale-90`}>
                {b.text ? <span className="text-sm font-black">{b.text}</span> : <span className="text-2xl">{b.i}</span>}
              </button>
            ))}
            {currentMood && (
              <button type="button" onClick={stopMoodMusic} aria-label="Stop music" title="Stop music" className="flex h-12 w-12 items-center justify-center rounded-2xl border-[4px] border-black bg-[#B0BEC5] shadow-[0_4px_0_rgba(0,0,0,1)] transition-all hover:translate-y-1 hover:shadow-none active:scale-90">
                <span className="text-2xl">⏸️</span>
              </button>
            )}
            {currentMood && (
              <div className={`ml-2 rounded-full border-[3px] border-black px-4 py-2 text-sm font-black text-black shadow-[0_4px_0_rgba(0,0,0,1)] animate-pulse ${MOOD_BADGE_COLORS[currentMood] || 'bg-white'}`}>
                Current Mood: {moodLabel} 🎧
              </div>
            )}
          </div>

          <div className="flex flex-1 overflow-hidden">
            <aside className="flex w-56 flex-col border-r-[4px] border-black bg-[#B4D4F8]">
              <div className="flex gap-2 border-b-[4px] border-black bg-[#FFCC99] p-3">
                {Object.keys(TABS).map((cat) => (
                  <button key={cat} type="button" onClick={() => setActiveTab(cat)} className={`h-12 w-12 rounded-2xl border-[4px] border-black text-2xl shadow-[0_4px_0_rgba(0,0,0,1)] transition-all ${activeTab === cat ? 'translate-y-1 bg-[#FFF9C4] shadow-none' : 'bg-white'}`}>{TABS[cat]}</button>
                ))}
              </div>
              <div className="flex-1 overflow-y-auto p-4 scrollbar-hide">
                <div className={`grid gap-3 pb-8 ${activeTab === 'scenes' ? 'grid-cols-3' : 'grid-cols-2'}`}>
                  {DATA[activeTab].map((item, idx) => (
                    <div
                      key={idx}
                      draggable
                      onClick={() => {
                        if (activeTab === 'scenes') applySceneToCurrentCanvas(item.id)
                      }}
                      onDragStart={(e) => {
                        e.dataTransfer.effectAllowed = 'copy'
                        if (activeTab === 'scenes') {
                          const payload = `scene:${item.id}`
                          e.dataTransfer.setData('text/plain', payload)
                          e.dataTransfer.setData('text', payload)
                          dragPayloadRef.current = payload
                        } else {
                          e.dataTransfer.setData('text/plain', item)
                          e.dataTransfer.setData('text', item)
                          dragPayloadRef.current = item
                        }
                      }}
                      onDragEnd={() => {
                        dragPayloadRef.current = ''
                      }}
                      className={activeTab === 'scenes'
                        ? 'aspect-square cursor-grab rounded-2xl border-[4px] border-black shadow-[0_5px_0_rgba(0,0,0,1)] transition-transform hover:scale-105 active:cursor-grabbing'
                        : 'flex aspect-square cursor-grab select-none items-center justify-center rounded-full border-[4px] border-black bg-white text-3xl shadow-[0_5px_0_rgba(0,0,0,1)] transition-transform hover:scale-110 active:cursor-grabbing'}
                      style={activeTab === 'scenes' ? { backgroundColor: item.fill } : undefined}
                    >
                      {activeTab === 'scenes' ? null : item}
                    </div>
                  ))}
                </div>
              </div>
            </aside>

            <main className="canvas-scroll-area relative flex w-0 min-w-0 flex-1 flex-nowrap items-start gap-12 overflow-x-auto overflow-y-hidden bg-[#E8F5E9] p-10 whitespace-nowrap">
              {isGridMode ? (
                <div className="h-full w-full overflow-y-auto">
                  <div className="grid grid-cols-2 gap-4 p-8 max-w-4xl mx-auto">
                    {gridRows.map((rowPanels, rowIndex) => (
                      <div
                        key={`row-${rowIndex}`}
                        ref={(node) => {
                          if (node) gridRowRefs.current[`row-${rowIndex}`] = node
                          else delete gridRowRefs.current[`row-${rowIndex}`]
                        }}
                        className="col-span-2 flex items-stretch justify-center gap-0"
                      >
                        {rowPanels.length === 2 ? (
                          <>
                            {rowPanels.map((panel, panelIdx) => (
                              <div
                                key={panel.uniqueId}
                                ref={(node) => setBoxRef(panel.uniqueId, node)}
                                onClick={() => {
                                  activeIndex.current = panel.uniqueId
                                  setActiveId(panel.uniqueId)
                                }}
                                onDragOver={handleCanvasDragOver}
                                onDrop={handleCanvasDrop}
                                className={isGridPanelActive(panel.uniqueId)
                                  ? 'canvas-container-wrapper relative overflow-hidden rounded-[20px] border-[6px] border-black bg-white shadow-[0_20px_38px_rgba(0,0,0,0.22)]'
                                  : 'canvas-container-wrapper relative overflow-hidden rounded-[20px] border-[4px] border-black bg-white shadow-[0_15px_30px_rgba(0,0,0,0.1)]'}
                                data-canvas-id={panel.uniqueId}
                                style={{ width: panel.width, height: panel.height }}
                              >
                                {isGridPanelActive(panel.uniqueId) && (
                                  <div className="pointer-events-none absolute inset-0 z-10">
                                    <button
                                      type="button"
                                      onClick={(e) => { e.stopPropagation(); deleteGridPanel(panel.uniqueId) }}
                                      className="pointer-events-auto absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full border-[3px] border-black bg-white text-xs font-black"
                                    >
                                      X
                                    </button>
                                  </div>
                                )}
                              </div>
                            )).reduce((acc, panelEl, idx) => {
                              if (idx === 0) {
                                acc.push(panelEl)
                                acc.push(
                                  <div
                                    key={`gutter-${rowIndex}`}
                                    role="separator"
                                    aria-label="Resize panel pair"
                                    onMouseDown={(e) => {
                                      e.preventDefault()
                                      const left = rowPanels[0]
                                      const right = rowPanels[1]
                                      setResizingPair({
                                        rowKey: `row-${rowIndex}`,
                                        leftId: left.uniqueId,
                                        rightId: right.uniqueId,
                                        initialLeft: left.width,
                                        initialRight: right.width,
                                      })
                                      setActiveId(left.uniqueId)
                                    }}
                                    className="mx-2 w-[4px] cursor-col-resize rounded-full bg-[#7A7A7A]"
                                  />,
                                )
                              } else {
                                acc.push(panelEl)
                              }
                              return acc
                            }, [])}
                          </>
                        ) : (
                          <div
                            ref={(node) => setBoxRef(rowPanels[0].uniqueId, node)}
                            onClick={() => {
                              activeIndex.current = rowPanels[0].uniqueId
                              setActiveId(rowPanels[0].uniqueId)
                            }}
                            onDragOver={handleCanvasDragOver}
                            onDrop={handleCanvasDrop}
                            className={isGridPanelActive(rowPanels[0].uniqueId)
                              ? 'canvas-container-wrapper relative overflow-hidden rounded-[20px] border-[6px] border-black bg-white shadow-[0_20px_38px_rgba(0,0,0,0.22)]'
                              : 'canvas-container-wrapper relative overflow-hidden rounded-[20px] border-[4px] border-black bg-white shadow-[0_15px_30px_rgba(0,0,0,0.1)]'}
                            data-canvas-id={rowPanels[0].uniqueId}
                            style={{ width: rowPanels[0].width, height: rowPanels[0].height }}
                          >
                            {isGridPanelActive(rowPanels[0].uniqueId) && (
                              <div className="pointer-events-none absolute inset-0 z-10">
                                <button
                                  type="button"
                                  onClick={(e) => { e.stopPropagation(); deleteGridPanel(rowPanels[0].uniqueId) }}
                                  className="pointer-events-auto absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full border-[3px] border-black bg-white text-xs font-black"
                                >
                                  X
                                </button>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                  <div className="pb-8 flex justify-center">
                    <button
                      type="button"
                      onClick={addGridPanel}
                      className="flex h-16 w-16 items-center justify-center rounded-full border-[4px] border-black bg-[#B4D4F8] text-4xl font-black text-black shadow-[0_8px_0_rgba(0,0,0,1)]"
                    >
                      +
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className={`flex flex-nowrap items-start gap-8 px-12 ${ids.length === 1 ? 'w-full justify-center' : 'min-w-max justify-start'}`}>
                    {ids.map((id, idx) => (
                      <div key={id} className="flex shrink-0 flex-col items-center gap-3">
                        <div className={activeCanvasIndex === idx
                          ? 'text-sm font-extrabold uppercase tracking-wide text-black'
                          : 'text-sm font-black uppercase tracking-wide text-black'}
                        >
                          Page {idx + 1}
                        </div>
                        <div
                          ref={(node) => setBoxRef(String(idx), node)}
                          onClick={() => {
                            activeIndex.current = String(idx)
                            setActiveId(String(idx))
                            setActiveCanvasIndex(idx)
                          }}
                          onDragOver={handleCanvasDragOver}
                          onDrop={handleCanvasDrop}
                          className={activeCanvasIndex === idx
                            ? 'canvas-container-wrapper relative overflow-hidden rounded-[20px] border-[6px] border-black bg-white shadow-[0_20px_38px_rgba(0,0,0,0.22)]'
                            : 'canvas-container-wrapper relative overflow-hidden rounded-[20px] border-[4px] border-black bg-white shadow-[0_15px_30px_rgba(0,0,0,0.1)]'}
                          data-index={idx}
                          data-canvas-id={String(idx)}
                          style={{ width: W, height: H }}
                        />
                      </div>
                    ))}
                  </div>
                  {unlimited && (
                    <button type="button" onClick={() => setIds((prev) => [...prev, makeId()])} className="fixed bottom-8 right-8 flex h-16 w-16 items-center justify-center rounded-full border-[4px] border-black bg-[#B4D4F8] text-4xl font-black text-black shadow-[0_8px_0_rgba(0,0,0,1)]">+</button>
                  )}
                </>
              )}
            </main>
          </div>
        </div>
      </div>

      <div className="mt-4 flex justify-center">
        <div className="rounded-full border-[4px] border-black bg-white px-8 py-3 font-black uppercase tracking-wider text-black shadow-[0_4px_0_rgba(0,0,0,1)]">Drag stickers ✨ Make a story!</div>
      </div>
    </div>
  )
}
