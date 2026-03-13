import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Plane, MoonStar, Sun, Monitor, Eye, Share2, Trash2, Hotel, UserRound, LogOut, Archive, Route, ChevronLeftCircle, ChevronRightCircle, ChevronLeft, ChevronRight, Languages, Plus, Pencil, FerrisWheel, Check } from 'lucide-react'
import itineraryMd from './Template/Seven+Hachi_March_2026.md?raw'
import './App.css'

type Theme = 'light' | 'dark' | 'system'

type Page = 'new' | 'journies' | 'memories' | 'language' | 'profile'

type TileDef = {
  label: string
  area: number
  col: number
  durationOverride?: number
}

const tilesForPage = (page: Page): TileDef[] => {
  switch (page) {
    case 'journies':
      return [
        { label: 'Prev', area: 1, col: 11 },
        { label: 'Vol', area: 2, col: 4 },
        { label: 'Travellers', area: 3, col: 6 },
        { label: 'Date', area: 2, col: 9 },
        { label: 'Next', area: 1, col: 12 },
        { label: 'Hero', area: 20, col: 4, durationOverride: 240 },
        { label: 'Hotels', area: 8, col: 9 },
        { label: 'Activity', area: 4, col: 9 },
        { label: 'Airline', area: 4, col: 11 },
        { label: 'View', area: 3, col: 4 },
        { label: 'Edit', area: 1, col: 7 },
        { label: 'Share', area: 2, col: 8 },
        { label: 'Archive', area: 1, col: 10 },
        { label: 'Delete', area: 2, col: 11 },
      ]
    case 'new':
    case 'memories':
      return [{ label: 'Hero', area: 20, col: 4, durationOverride: 240 }]
    case 'language':
      return [
        { label: 'Français', area: 6, col: 4 },
        { label: 'English', area: 6, col: 4 },
        { label: '繁體中文', area: 6, col: 7 },
        { label: '日本語', area: 6, col: 9 },
      ]
    case 'profile':
      return [
        { label: 'Display Name', area: 3, col: 4 },
        { label: 'Email', area: 6, col: 4 },
        { label: 'Theme', area: 8, col: 7 },
        { label: 'Logout', area: 6, col: 11 },
      ]
    default:
      return []
  }
}

const FLIP_BASE_MS = 1200

const darkenHex = (hex: string, amount = 0.2) => {
  const m = hex.match(/^#?([0-9a-fA-F]{6})$/)
  if (!m) return hex
  const n = parseInt(m[1], 16)
  const r = Math.max(0, Math.floor(((n >> 16) & 0xff) * (1 - amount)))
  const g = Math.max(0, Math.floor(((n >> 8) & 0xff) * (1 - amount)))
  const b = Math.max(0, Math.floor((n & 0xff) * (1 - amount)))
  const toHex = (v: number) => v.toString(16).padStart(2, '0')
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`
}

const readableTextForHex = (hex: string) => {
  const m = hex.match(/^#?([0-9a-fA-F]{6})$/)
  if (!m) return '#0a1733'
  const n = parseInt(m[1], 16)
  const r = (n >> 16) & 0xff
  const g = (n >> 8) & 0xff
  const b = n & 0xff
  const norm = [r, g, b].map((v) => {
    const c = v / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  const lum = 0.2126 * norm[0] + 0.7152 * norm[1] + 0.0722 * norm[2]
  return lum > 0.6 ? '#0a1733' : '#f5f7fb'
}

const pickForeground = (hex: string) => {
  const m = hex.match(/^#?([0-9a-fA-F]{6})$/)
  if (!m) return '#f5f7fb'
  const n = parseInt(m[1], 16)
  const r = (n >> 16) & 0xff
  const g = (n >> 8) & 0xff
  const b = n & 0xff
  const srgb = [r, g, b].map((v) => {
    const c = v / 255
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
  })
  const lum = 0.2126 * srgb[0] + 0.7152 * srgb[1] + 0.0722 * srgb[2]
  return lum > 0.6 ? '#0a1733' : '#f5f7fb'
}

function AutoShrinkText({ text, className, sizes = [14, 12, 10], block = true, wrap = false }: { text: string, className?: string, sizes?: number[], block?: boolean, wrap?: boolean }) {
  const [fontSize, setFontSize] = useState(sizes[0])
  const ref = useRef<HTMLSpanElement | null>(null)

  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    for (const size of sizes) {
      el.style.fontSize = `${size}px`
      if (el.scrollWidth <= el.clientWidth) {
        setFontSize(size)
        return
      }
    }
    setFontSize(sizes[sizes.length - 1])
  }, [sizes, text])

  return (
    <span
      ref={ref}
      className={className}
      style={{
        fontSize: `${fontSize}px`,
        display: block ? 'block' : 'inline-block',
        whiteSpace: wrap ? 'normal' : 'nowrap',
        overflow: wrap ? 'visible' : 'hidden',
        textOverflow: wrap ? 'clip' : 'ellipsis',
        width: block ? '100%' : 'auto',
        wordBreak: wrap ? 'break-word' : 'normal',
      }}
      title={text}
    >
      {text}
    </span>
  )
}

function extractTripData(md: string) {
  const pick = (re: RegExp) => md.match(re)?.[1]?.trim() || '—'
  const destination = pick(/Destination:\s*(.+)/i)
  const travelersRaw = pick(/Travellers_Names:\s*(.+)/i) !== '—' ? pick(/Travellers_Names:\s*(.+)/i) : pick(/Travelers_Names:\s*(.+)/i)
  const travelersCount = pick(/Travellers_Count:\s*(.+)/i) !== '—' ? pick(/Travellers_Count:\s*(.+)/i) : pick(/Travelers_Count:\s*(.+)/i)
  const period = pick(/Period:\s*(.+)/i)
  const flightOutbound = pick(/Outbound:\s*(.+)/i)
  const flightInbound = pick(/Inbound:\s*(.+)/i)
  const naebaHotel = pick(/Naeba Accommodation[\s\S]*?Hotel:\s*([^\n]+)/i)
  const tokyoHotel = pick(/Tokyo Accommodation[\s\S]*?Hotel:\s*([^\n]+)/i)
  const airline = pick(/Airline:\s*(.+)/i)
  const tripsCount = pick(/Trips_Count:\s*(\d+)/i)
  const travelers = travelersRaw !== '—' ? travelersRaw : pick(/Travellers:\s*(.+)/i) !== '—' ? pick(/Travellers:\s*(.+)/i) : pick(/Travelers:\s*(.+)/i)
  return { destination, travelers, travelersCount, period, flightOutbound, flightInbound, naebaHotel, tokyoHotel, airline, tripsCount }
}

function parseTripStructure(md: string): string[] {
  const lines = md.split('\n')
  const out: string[] = []
  let inBlock = false
  for (const line of lines) {
    if (/^\s*Trip Structure:/i.test(line)) { inBlock = true; continue }
    if (inBlock) {
      if (!line.trim()) break
      if (/^-\s+/.test(line)) {
        out.push(line.replace(/^-\s+/, '').trim())
      } else {
        break
      }
    }
  }
  return out
}

function splitDates(period: string) {
  const match = period.match(/(\d{4}-\d{2}-\d{2}).*(\d{4}-\d{2}-\d{2})/)
  if (!match) return { start: '—', end: '—' }
  return { start: match[1], end: match[2] }
}

const extractSecondStop = (gradient: string | null, fallback: string) => {
  if (!gradient) return fallback
  const match = gradient.match(/,\s*(#[0-9a-fA-F]{3,8})[^#]*$/)
  if (match && match[1]) return match[1]
  const stops = gradient.match(/#[0-9a-fA-F]{3,8}/g)
  if (stops && stops[1]) return stops[1]
  return fallback
}

function App() {
  const [theme, setTheme] = useState<Theme>('system')
  const [accentColor, setAccentColor] = useState('#ff3fd1')
  const [accentGradient, setAccentGradient] = useState('linear-gradient(135deg, #ff5fa0, #ff7a1a)')
  const [showModal, setShowModal] = useState(false)
  const [modalTitle, setModalTitle] = useState('')
  const [modalBody, setModalBody] = useState('')
  const [page, setPage] = useState<Page>('journies')
  const [flipToken, setFlipToken] = useState(false)
  const [flipPhase, setFlipPhase] = useState<'in' | 'out'>('in')
  const [languageSel, setLanguageSel] = useState<'fr' | 'en' | 'zh' | 'ja'>('en')
  const [showOverlay, setShowOverlay] = useState(false)
  const wmState = useMemo(() => ({
    fr: { x: 34.4, y: 34.5, rot: -30 },
    en: { x: 29.2, y: 23.9, rot: -30 },
    zh: { x: 88.1, y: 11.7, rot: -30 },
    ja: { x: 70.5, y: 25.4, rot: -20 },
  }), [])

  const t = useMemo(() => {
    const en: Record<string, string> = {
      new: 'NEW',
      myJournies: 'MY JOURNIES',
      memories: 'MEMORIES',
      language: 'LANGUAGE',
      profile: 'PROFILE',
      vol: 'VOL.',
      nights: 'NIGHTS',
      activity: 'SKIING',
      hotels: 'HOTELS',
      view: 'VIEW',
      edit: 'EDIT',
      share: 'SHARE',
      archive: 'ARCHIVE',
      delete: 'DELETE',
      arriveBy: 'ARRIVE BY',
      archivedList: 'Archived trips list',
      newTripPrompt: 'Tap to start a new trip',
      close: 'Close',
      logout: 'LOG OUT',
      displayName: 'Display Name',
      email: 'Email',
      theme: 'Theme',
      light: 'Light',
      dark: 'Dark',
      system: 'System',
    }
    const fr: Record<string, string> = {
      new: 'NOUVEAU',
      myJournies: 'MES VOYAGES',
      memories: 'ARCHIVES',
      language: 'LANGUE',
      profile: 'PROFIL',
      vol: 'VOL.',
      nights: 'NUITS',
      activity: 'SKI',
      view: 'VOIR',
      edit: 'ÉDITER',
      share: 'PARTAGER',
      archive: 'ARCHIVER',
      delete: 'SUPPRIMER',
      arriveBy: 'ARRIVER AVANT',
      archivedList: 'Liste des voyages archivés',
      newTripPrompt: 'Commencer un nouveau voyage',
      close: 'Fermer',
      logout: 'DÉCONNEXION',
      displayName: 'Nom affiché',
      email: 'Email',
      theme: 'Thème',
      light: 'Clair',
      dark: 'Sombre',
      system: 'Système',
      hotels: 'HÔTELS',
    }
    const dict = languageSel === 'fr' ? fr : en
    return (key: string) => dict[key] || key
  }, [languageSel])

  const tripData = useMemo(() => extractTripData(itineraryMd), [])
  const tripsCount = useMemo(() => Number(tripData.tripsCount) || 1, [tripData.tripsCount])
  const { start: startDate, end: endDate } = useMemo(() => splitDates(tripData.period), [tripData.period])
  const dateDisplay = useMemo(() => {
    const start = new Date(startDate)
    const end = new Date(endDate)
    const fmtMonth = (d: Date) => d.toLocaleString('en-US', { month: 'short' }).toUpperCase()
    const sMonth = fmtMonth(start)
    const eMonth = fmtMonth(end)
    const monthText = sMonth === eMonth ? sMonth : `${sMonth} – ${eMonth}`
    const yearText = start.getFullYear() === end.getFullYear() ? `${start.getFullYear()}` : `${start.getFullYear()} – ${end.getFullYear()}`
    const sDay = start.getDate()
    const eDay = end.getDate()
    return { monthText, yearText, sDay, eDay }
  }, [startDate, endDate])
  const travelerNames = useMemo(() => tripData.travelers
    .split(/[,/&]+/)
    .map((n) => n.trim())
    .filter(Boolean)
    .map((n) => n.split(/\s+/)[0]), [tripData.travelers])
  const travelerCount = travelerNames.length || Number(tripData.travelersCount) || Number(tripData.travelers) || 0
  const travelerDisplayNames = travelerNames.length ? travelerNames.join(' · ') : tripData.travelers
  const tripStructure = useMemo(() => parseTripStructure(itineraryMd), [])
  const mainActivity = useMemo(() => {
    const ski = tripStructure.find((item) => /ski/i.test(item))
    return ski || tripStructure[0] || 'Activity'
  }, [tripStructure])

  const flightAirports = useMemo(() => {
    const airportMatches = [...itineraryMd.matchAll(/Depart\s+([A-Z]{3})\b/g)].map((m) => m[1].toUpperCase())
    const terminalMatches = [...itineraryMd.matchAll(/Terminal\s*(\d+)/gi)].map((m) => `T${m[1]}`)
    return {
      outboundAirport: airportMatches[0] || 'TPE',
      inboundAirport: airportMatches[1] || airportMatches[0] || 'NRT',
      outboundTerminal: terminalMatches[0] || '',
      inboundTerminal: terminalMatches[1] || terminalMatches[0] || '',
    }
  }, [])

  const parseFlightDate = (dateStr: string, timeStr: string) => {
    if (!dateStr || !timeStr) return null
    const match = timeStr.match(/(\d{1,2}:\d{2})(?:\s*\(GMT([+-]?\d+)\))?/i)
    if (!match) return null
    const time = match[1]
    const offsetRaw = match[2]
    const hours = offsetRaw ? Number(offsetRaw) : undefined
    const tz = hours === undefined ? '' : `${hours >= 0 ? '+' : '-'}${Math.abs(hours).toString().padStart(2, '0')}:00`
    const dt = new Date(`${dateStr}T${time}${tz}`)
    return isNaN(dt.getTime()) ? null : dt
  }

  const nextFlight = useMemo(() => {
    const now = new Date()
    const outbound = parseFlightDate(startDate, tripData.flightOutbound)
    const inbound = parseFlightDate(endDate, tripData.flightInbound)
    const candidates = [outbound, inbound].filter((d): d is Date => !!d)
    if (!candidates.length) return null
    const future = candidates.filter((d) => d.getTime() >= now.getTime())
    const chosen = (future.length ? future : candidates)[0]
    const arrivalBy = new Date(chosen.getTime() - 3 * 60 * 60 * 1000)
    const formatTime = (d: Date) => d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    return {
      departure: chosen,
      arrivalBy,
      label: chosen === outbound ? 'Outbound' : 'Inbound',
      departureText: formatTime(chosen),
      arriveByText: formatTime(arrivalBy),
    }
  }, [startDate, endDate, tripData.flightOutbound, tripData.flightInbound])

  const flightMeta = useMemo(() => {
    if (!nextFlight) return null
    const isOutbound = nextFlight.label === 'Outbound'
    return {
      airline: tripData.airline || '—',
      airport: isOutbound ? flightAirports.outboundAirport : flightAirports.inboundAirport,
      terminal: isOutbound ? flightAirports.outboundTerminal : flightAirports.inboundTerminal,
    }
  }, [flightAirports.inboundAirport, flightAirports.inboundTerminal, flightAirports.outboundAirport, flightAirports.outboundTerminal, nextFlight, tripData.airline])

  useEffect(() => {
    const apply = (mode: 'light' | 'dark') => document.documentElement.setAttribute('data-theme', mode)
    if (theme === 'system') {
      const mql = window.matchMedia('(prefers-color-scheme: dark)')
      apply(mql.matches ? 'dark' : 'light')
      const handler = (e: MediaQueryListEvent) => apply(e.matches ? 'dark' : 'light')
      mql.addEventListener('change', handler)
      return () => mql.removeEventListener('change', handler)
    }
    apply(theme)
  }, [theme])

  const openModal = (title: string, body: string) => {
    setModalTitle(title)
    setModalBody(body)
    setShowModal(true)
  }

  const resolvedTheme = useMemo<'light' | 'dark'>(() => {
    if (theme !== 'system') return theme
    if (typeof window === 'undefined') return 'light'
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  }, [theme])

  useEffect(() => {
    const pathToPage = (p: string): Page => {
      const lp = p.toLowerCase()
      if (lp.startsWith('/new')) return 'new'
      if (lp.startsWith('/memories')) return 'memories'
      if (lp.startsWith('/language')) return 'language'
      if (lp.startsWith('/profile')) return 'profile'
      return 'journies'
    }

    const initial = pathToPage(window.location.pathname)
    setPage(initial)
    if (initial === 'journies' && !window.location.pathname.toLowerCase().startsWith('/myjournies')) {
      window.history.replaceState({}, '', '/myjournies/')
    }

    const onPop = () => {
      setPage(pathToPage(window.location.pathname))
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  const navigate = (next: Page) => {
    setFlipPhase('out')
    setFlipToken((v) => !v)
    const pageToPath: Record<Page, string> = {
      new: '/new/',
      journies: '/myjournies/',
      memories: '/memories/',
      language: '/language/',
      profile: '/profile/',
    }
    const url = pageToPath[next] || '/myjournies/'
    const currentTiles = tilesForPage(page)
    const firstGroupMax = currentTiles.reduce((acc, tile) => {
      const duration = tile.durationOverride ?? FLIP_BASE_MS / Math.max(tile.area, 1)
      const group = Math.max(0, Math.floor((tile.col - 1) / 2))
      if (group !== 0) return acc
      return Math.max(acc, duration)
    }, 0)
    const waitMs = Math.max(240, firstGroupMax) + 50
    setTimeout(() => {
      setPage(next)
      window.history.pushState({}, '', url)
      setFlipPhase('in')
      setFlipToken((v) => !v)
    }, waitMs)
  }

  const mangoPrimary = '#f6c84b'
  const mangoSecondary = '#f0c337'
  const mangoGradient = `linear-gradient(135deg, ${mangoPrimary}, ${mangoSecondary})`

  const paletteLight = ['#ff5fa0', '#ff7a1a', '#2ec4c7']
  const paletteDark = [mangoPrimary]
  const currentPalette = resolvedTheme === 'dark' ? paletteDark : paletteLight

  const gradientOptions = [
    { name: 'Mango', gradient: mangoGradient, primary: mangoPrimary },
    { name: 'Raspberry', gradient: 'linear-gradient(135deg, #f1568a, #c02876)', primary: '#f1568a' },
    { name: 'Chill Vibes', gradient: 'linear-gradient(135deg, #13c7aa, #5b6cf4)', primary: '#13c7aa' },
    { name: 'Sea Glass', gradient: 'linear-gradient(135deg, #16b6b1, #67d2ff)', primary: '#16b6b1' },
    { name: 'Slacker', gradient: 'linear-gradient(135deg, #f24f8d, #3aa2ff)', primary: '#f24f8d' },
    { name: 'Lemon Lime', gradient: 'linear-gradient(135deg, #f0c337, #62be3f)', primary: '#f0c337' },
    { name: 'Sunrise', gradient: 'linear-gradient(135deg, #fca048, #e85a9b)', primary: '#fca048' },
  ]

  const visibleGradients = useMemo(
    () => (resolvedTheme === 'dark'
      ? gradientOptions
      : gradientOptions.filter((g) => g.name !== 'Mango')),
    [resolvedTheme, gradientOptions],
  )

  const currentAccentName = useMemo(() => {
    const exact = gradientOptions.find((g) => g.gradient === accentGradient)
    if (exact) return exact.name
    const byPrimary = gradientOptions.find((g) => g.primary.toLowerCase() === accentColor.toLowerCase())
    if (byPrimary) return byPrimary.name
    return 'Custom'
  }, [accentGradient, accentColor, gradientOptions])

  const accentTextColor = useMemo(() => readableTextForHex(accentColor), [accentColor])

  useEffect(() => {
    const hasGradient = !!accentGradient
    if (resolvedTheme === 'dark') {
      if (!hasGradient) {
        setAccentColor(mangoPrimary)
        setAccentGradient(mangoGradient)
      }
      return
    }
    if (accentColor.toLowerCase() === mangoPrimary.toLowerCase() || accentGradient === mangoGradient) {
      const fallback = paletteLight[0]
      setAccentColor(fallback)
      setAccentGradient(`linear-gradient(135deg, ${fallback}, ${fallback})`)
      return
    }
    if (!hasGradient && !currentPalette.includes(accentColor)) {
      const fallback = currentPalette[0]
      setAccentColor(fallback)
      setAccentGradient(`linear-gradient(135deg, ${fallback}, ${fallback})`)
    }
  }, [currentPalette, accentColor, accentGradient, resolvedTheme, mangoGradient, mangoPrimary, paletteLight])

  useEffect(() => {
    const secondary = extractSecondStop(accentGradient, accentColor)
    document.documentElement.style.setProperty('--accent', accentColor)
    document.documentElement.style.setProperty('--accent-secondary', secondary)
    document.documentElement.style.setProperty('--accent-gradient', accentGradient || accentColor)
    document.documentElement.style.setProperty('--accent-foreground', accentTextColor)
  }, [accentColor, accentGradient])

  const airlineMetaText = `${flightMeta?.airline || '—'} · ${flightMeta?.airport || '—'} ${flightMeta?.terminal || ''} · ${nextFlight?.departureText || '—'}`

  const airlineCode = useMemo(() => {
    const airlineName = (tripData.airline || '').trim().toUpperCase()
    if (airlineName) {
      const token = airlineName.split(/\s+/)[0].replace(/[^A-Z]/g, '')
      if (token) return token
    }
    const flightCode = (tripData.flightOutbound || tripData.flightInbound || '').toUpperCase()
    const prefixMatch = flightCode.match(/([A-Z]{2,3})\d/)
    if (prefixMatch) return prefixMatch[1]
    return ''
  }, [tripData.airline, tripData.flightInbound, tripData.flightOutbound])
  const airlineLogoSrc = useMemo(() => {
    if (!airlineCode) return null
    const base = (import.meta as any).env?.BASE_URL || '/'
    const faPath = `${base}airline-logos/flightaware/${airlineCode}.png`
    const rbPath = `${base}airline-logos/radarbox/${airlineCode}.png`
    return { primary: faPath, fallback: rbPath }
  }, [airlineCode])

  const [airlineLogoCurrent, setAirlineLogoCurrent] = useState<string | null>(null)
  useEffect(() => {
    setAirlineLogoCurrent(airlineLogoSrc?.primary || null)
  }, [airlineLogoSrc?.primary])

  const [airlineColors, setAirlineColors] = useState<Record<string, string>>({})
  useEffect(() => {
    const base = (import.meta as any).env?.BASE_URL || '/'
    fetch(`${base}airline-logos/logo_colors.json`).then(async (res) => {
      if (!res.ok) return
      const data = await res.json()
      setAirlineColors(data)
    }).catch(() => {})
  }, [])

  const airlineColor = useMemo(() => {
    const key = `${airlineCode}.png`
    const val = airlineColors[key]
    if (typeof val === 'string') return val
    if (val && typeof val === 'object' && 'primary' in val) return (val as any).primary as string
    return ''
  }, [airlineCode, airlineColors])

  const airlineColorSecondary = useMemo(() => {
    const key = `${airlineCode}.png`
    const val = airlineColors[key]
    if (val && typeof val === 'object' && 'secondary' in val) return (val as any).secondary as string
    return ''
  }, [airlineCode, airlineColors])

  const airlineColorDark = useMemo(() => (airlineColor ? darkenHex(airlineColor, 0.25) : ''), [airlineColor])
  const airlineForeground = useMemo(() => pickForeground(airlineColor || '#0a1733'), [airlineColor])

  const flipDiagnostics = useMemo(() => {
    const tiles = tilesForPage(page)
    return tiles.map(({ label, area, col, durationOverride }) => {
      const duration = durationOverride ?? FLIP_BASE_MS / Math.max(area, 1)
      const group = Math.max(0, Math.floor((col - 1) / 2))
      const delay = duration * 0.4 * group
      return `${label}: area ${area}, col ${col}, duration ${Math.round(duration)}ms, delay ${Math.round(delay)}ms`
    })
  }, [page])

  const flipStyle = (col: number, area: number, groupOverride?: number) => ({
    ['--flip-col' as string]: col,
    ['--flip-area' as string]: area,
    ['--flip-group' as string]: groupOverride ?? Math.max(0, Math.floor((col - 1) / 2)),
  })

  const hasConnection = useMemo(() => {
    const outbound = parseFlightDate(startDate, tripData.flightOutbound)
    const inbound = parseFlightDate(endDate, tripData.flightInbound)
    const flights = [outbound, inbound].filter((d): d is Date => !!d)
    if (flights.length < 2) return false
    const sorted = flights.sort((a, b) => a.getTime() - b.getTime())
    const upcoming = sorted.filter((d) => d.getTime() >= Date.now())
    const windowFlights = upcoming.length >= 2 ? upcoming : sorted.slice(-2)
    if (windowFlights.length < 2) return false
    const diff = windowFlights[1].getTime() - windowFlights[0].getTime()
    return diff <= 24 * 60 * 60 * 1000
  }, [endDate, startDate, tripData.flightInbound, tripData.flightOutbound])

  return (
    <div className="shell">
      <main className={`board flip-phase-${flipPhase}`}>
        <div className="tile t-logo-icon logo-plain">
          <div className="logo">LY</div>
        </div>
        <div className="tile t-logo-text info">
          <div className="logo-word">LUCE</div>
        </div>

        <div className={`tile t-new clickable ${page === 'new' ? 'active' : ''}`} onClick={() => navigate('new')}><span className="icon-circle"><Plus size={18} /></span> {t('new')}</div>
        <div className={`tile t-mytrips clickable square-icon ${page === 'journies' ? 'active' : ''}`} onClick={() => navigate('journies')}><span className="icon-circle"><Route size={18} /></span> {t('myJournies')}</div>
        <div className={`tile t-archived clickable ${page === 'memories' ? 'active' : ''}`} onClick={() => navigate('memories')}><span className="icon-circle"><Archive size={18} /></span> {t('memories')}</div>
        <div className={`tile t-lang clickable tall-icon ${page === 'language' ? 'active' : ''}`} onClick={() => navigate('language')}><span className="icon-circle"><Languages size={18} /></span> {t('language')}</div>
        <div className={`tile t-account clickable ${page === 'profile' ? 'active' : ''}`} onClick={() => navigate('profile')}>
          <div className="profile-wrap">
            <div className="profile-label"><span className="icon-circle"><UserRound size={18} /></span> {t('profile')}</div>
          </div>
        </div>

        {page === 'journies' && (
          <>
            <div
              className={`tile t-trip-prev info flip-tile ${tripsCount < 2 ? 'disabled' : 'clickable'}`}
              data-flip={flipToken ? 'a' : 'b'}
              style={flipStyle(11, 1)}
              role="button"
              aria-disabled={tripsCount < 2}
              onClick={() => {
                if (tripsCount < 2) return
                openModal('Prev trip', 'Go to previous trip')
              }}
            >
              <ChevronLeft size={22} />
            </div>
            <div className="tile t-vol info flip-tile" data-flip={flipToken ? 'a' : 'b'} style={flipStyle(5, 2)}>
              <AutoShrinkText text={t('vol')} className="vol-label" sizes={[14, 12, 10]} block={false} />
              <AutoShrinkText text="#001" className="vol-number" sizes={[48, 46, 44]} block={false} />
            </div>
            <div className="tile t-travelers info flip-tile" data-flip={flipToken ? 'a' : 'b'} style={flipStyle(7, 3)}>
              <div className="travelers-count"><UserRound size={14} strokeWidth={3} /><AutoShrinkText text={`${travelerCount || tripData.travelers}`} className="travelers-count-number" sizes={[14, 12, 10]} block={false} /></div>
              <AutoShrinkText text={travelerDisplayNames} className="travelers-names" sizes={[48, 46, 44]} block={false} wrap />
            </div>
            <div className="tile t-date info flip-tile" data-flip={flipToken ? 'a' : 'b'} style={flipStyle(10, 2)}>
              <AutoShrinkText text={`${dateDisplay.monthText} ${dateDisplay.yearText}`} className="date-shared" sizes={[14, 12, 10]} block={false} />
              <div className="date-days"><AutoShrinkText text={`${dateDisplay.sDay}`} className="date-day" sizes={[48, 46, 44]} block={false} /><span className="date-sep">~</span><AutoShrinkText text={`${dateDisplay.eDay}`} className="date-day" sizes={[48, 46, 44]} block={false} /></div>
            </div>
            <div
              className={`tile t-trip-next info flip-tile ${tripsCount < 2 ? 'disabled' : 'clickable'}`}
              data-flip={flipToken ? 'a' : 'b'}
              style={flipStyle(12, 1)}
              role="button"
              aria-disabled={tripsCount < 2}
              onClick={() => {
                if (tripsCount < 2) return
                openModal('Next trip', 'Go to next trip')
              }}
            >
              <ChevronRight size={22} />
            </div>
            <div className="tile t-hero clickable flip-tile" data-flip={flipToken ? 'a' : 'b'} style={flipStyle(4, 20)} onClick={() => openModal('Hero', 'Open hero view')}>
              <div className="hero-wrap hero-name">
                <span className="hero-destination">{tripData.destination || 'Trip'}</span>
              </div>
            </div>
            <div className="tile t-hotels clickable flip-tile" data-flip={flipToken ? 'a' : 'b'} aria-label={t('hotels')} style={flipStyle(9, 8)}>
              <div className="hotel-overlay">
                <span className="icon-circle"><Hotel size={18} /></span>
                <span className="hotel-overlay-text">APA Hotel TKP Nippori Ekimae</span>
              </div>
            </div>
            <div className="tile t-activity clickable square-icon flip-tile" data-flip={flipToken ? 'a' : 'b'} style={flipStyle(9, 4)} onClick={() => openModal('Activity', mainActivity)}>
              <span className="icon-circle"><FerrisWheel size={16} /></span>
              <AutoShrinkText text={t('activity')} className="line" sizes={[18, 16, 14]} />
            </div>
            <div
              className={`tile t-airline clickable square-icon flip-tile ${airlineColor ? 'airline-colored' : ''} ${hasConnection ? 'has-connection' : ''}`}
              style={{
                ...flipStyle(11, 4),
                ...(airlineColor
                  ? {
                      ['--airline-color' as string]: airlineColor,
                      ['--airline-color-dark' as string]: airlineColorDark,
                      ['--airline-color-secondary' as string]: airlineColorSecondary || airlineColor,
                      ['--airline-foreground' as string]: airlineForeground,
                    }
                  : {}),
              }}
              onClick={() => openModal('Airline', `${tripData.flightOutbound} · ${tripData.flightInbound}`)}
            >
              <div className="airline-leading">
                <span className="airline-badge">
                  {airlineLogoCurrent ? (
                    <img
                      src={airlineLogoCurrent}
                      onError={() => {
                        if (airlineLogoSrc?.fallback && airlineLogoCurrent !== airlineLogoSrc.fallback) {
                          setAirlineLogoCurrent(airlineLogoSrc.fallback)
                        } else {
                          setAirlineLogoCurrent(null)
                        }
                      }}
                      alt={airlineCode || 'Airline logo'}
                    />
                  ) : (
                    <Plane size={16} />
                  )}
                </span>
              </div>
              <div className="airline-wrap">
                <AutoShrinkText text={airlineMetaText} className="airline-meta" />
                <div className="airline-arrive">
                  <span className="airline-arrive-label">{t('arriveBy')}</span>
                  <span className="airline-arrive-time">{nextFlight?.arriveByText || '—'}</span>
                </div>
              </div>
              {hasConnection && (
                <span className="airline-badge connection">
                  {airlineLogoCurrent ? (
                    <img src={airlineLogoCurrent} alt={airlineCode || 'Airline logo'} />
                  ) : (
                    <Plane size={16} />
                  )}
                </span>
              )}
            </div>
            <div className="tile t-view clickable wide-icon cta flip-tile" data-flip={flipToken ? 'a' : 'b'} style={flipStyle(4, 3)} onClick={() => openModal('View', 'Open view-only mode')}><span className="icon-circle"><Eye size={16} /></span> {t('view')}</div>
            <div className="tile t-edit clickable btn-1x1 flip-tile" data-flip={flipToken ? 'a' : 'b'} style={flipStyle(7, 1)} data-label={t('edit')} onClick={() => openModal('Edit', 'Flip to edit fields')} aria-label={t('edit')}><Pencil size={22} /></div>
            <div className="tile t-share clickable wide-icon cta flip-tile" data-flip={flipToken ? 'a' : 'b'} style={flipStyle(8, 2)} onClick={() => openModal('Share', 'Copy share link')}><span className="icon-circle"><Share2 size={16} /></span> {t('share')}</div>
            <div className="tile t-archive clickable btn-1x1 flip-tile" data-flip={flipToken ? 'a' : 'b'} style={flipStyle(10, 1)} data-label={t('archive')} onClick={() => openModal('Archive', 'Archive this trip')} aria-label={t('archive')}><Archive size={22} /></div>
            <div className="tile t-delete clickable wide-icon cta flip-tile" data-flip={flipToken ? 'a' : 'b'} style={flipStyle(11, 2)} onClick={() => openModal('Delete', 'Delete this trip')}><span className="icon-circle"><Trash2 size={16} /></span> {t('delete')}</div>
            <div className="tile t-pager info">
              <ChevronLeftCircle fill="currentColor" stroke="currentColor" size={18} />
              <ChevronRightCircle fill="currentColor" stroke="currentColor" size={18} />
            </div>
          </>
        )}
        {page === 'new' && (
          <>
            <div className="tile t-hero clickable flip-tile" data-flip={flipToken ? 'a' : 'b'} style={flipStyle(4, 20)} onClick={() => openModal('Create', 'Start a new trip flow')}>{t('newTripPrompt')}</div>
          </>
        )}
        {page === 'memories' && (
          <>
            <div className="tile t-hero clickable flip-tile" data-flip={flipToken ? 'a' : 'b'} style={flipStyle(4, 20)} onClick={() => openModal('Archive', 'Browse archived trips')}>{t('archivedList')}</div>
          </>
        )}
        {page === 'language' && (
          <>
            <div className={`tile t-lang-fr info clickable flip-tile ${languageSel === 'fr' ? 'lang-active' : ''}`} data-flip={flipToken ? 'a' : 'b'} style={{ ...flipStyle(4, 6), ['--wm-x' as string]: `${wmState.fr.x}%`, ['--wm-y' as string]: `${wmState.fr.y}%`, ['--wm-rot' as string]: `${wmState.fr.rot}deg` }} onClick={() => setLanguageSel('fr')}>
              {languageSel === 'fr' && <span className="lang-check"><Check size={14} /></span>}
              Français
            </div>
            <div className={`tile t-lang-en info clickable flip-tile ${languageSel === 'en' ? 'lang-active' : ''}`} data-flip={flipToken ? 'a' : 'b'} style={{ ...flipStyle(4, 6), ['--wm-x' as string]: `${wmState.en.x}%`, ['--wm-y' as string]: `${wmState.en.y}%`, ['--wm-rot' as string]: `${wmState.en.rot}deg` }} onClick={() => setLanguageSel('en')}>
              {languageSel === 'en' && <span className="lang-check"><Check size={14} /></span>}
              English
            </div>
            <div className={`tile t-lang-zh info clickable flip-tile ${languageSel === 'zh' ? 'lang-active' : ''}`} data-flip={flipToken ? 'a' : 'b'} style={{ ...flipStyle(7, 6), ['--wm-x' as string]: `${wmState.zh.x}%`, ['--wm-y' as string]: `${wmState.zh.y}%`, ['--wm-rot' as string]: `${wmState.zh.rot}deg` }} onClick={() => setLanguageSel('zh')}>
              {languageSel === 'zh' && <span className="lang-check"><Check size={14} /></span>}
              <div className="vertical-text">繁體中文</div>
            </div>
            <div className={`tile t-lang-ja info clickable flip-tile ${languageSel === 'ja' ? 'lang-active' : ''}`} data-flip={flipToken ? 'a' : 'b'} style={{ ...flipStyle(9, 6), ['--wm-x' as string]: `${wmState.ja.x}%`, ['--wm-y' as string]: `${wmState.ja.y}%`, ['--wm-rot' as string]: `${wmState.ja.rot}deg` }} onClick={() => setLanguageSel('ja')}>
              {languageSel === 'ja' && <span className="lang-check"><Check size={14} /></span>}
              <div className="vertical-text">日本語</div>
            </div>
          </>
        )}
        {page === 'profile' && (
          <>
            <div className="tile t-profile-name text-left info flip-tile" data-flip={flipToken ? 'a' : 'b'} style={flipStyle(4, 3)}>
              <div className="line">{t('displayName')}</div>
              <div className="subline">{tripData.travelers || 'Your name'}</div>
            </div>
            <div className="tile t-profile-email text-left info flip-tile" data-flip={flipToken ? 'a' : 'b'} style={flipStyle(4, 6)}>
              <div className="line">{t('email')}</div>
              <div className="subline">you@example.com</div>
            </div>
            <div className="tile t-profile-theme text-left info flip-tile" data-flip={flipToken ? 'a' : 'b'} style={flipStyle(7, 8)}>
              <div className="line">{t('theme')}</div>
              <div className="theme-toggle inline" aria-label="Theme picker">
                <button className={theme === 'light' ? 'active' : ''} onClick={() => setTheme('light')}><Sun size={14} /> {t('light')}</button>
                <button className={theme === 'dark' ? 'active' : ''} onClick={() => setTheme('dark')}><MoonStar size={14} /> {t('dark')}</button>
                <button className={theme === 'system' ? 'active' : ''} onClick={() => setTheme('system')}><Monitor size={14} /> {t('system')}</button>
              </div>
              <div className="theme-dot-name heading">{currentAccentName}</div>
              <div className="theme-dots" aria-label="Accent color dots">
                {visibleGradients.map((g) => {
                  const active = accentGradient === g.gradient || accentColor.toLowerCase() === g.primary.toLowerCase()
                  return (
                    <button
                      key={g.name}
                      className={`dot ${active ? 'active' : ''}`}
                      title={g.name}
                      style={{
                        background: g.gradient,
                        boxShadow: active
                          ? `0 0 0 2px rgba(245,247,251,0.95), 0 0 10px 2px ${g.primary}`
                          : '0 0 0 1px rgba(0,0,0,0.15)',
                        width: 18,
                        height: 18,
                        borderRadius: '50%',
                        border: 'none',
                        cursor: 'pointer',
                      }}
                      onClick={() => {
                        setAccentColor(g.primary)
                        setAccentGradient(g.gradient)
                      }}
                    />
                  )
                })}
              </div>
            </div>
            <div className="tile t-profile-logout clickable cta flip-tile" data-flip={flipToken ? 'a' : 'b'} style={flipStyle(11, 6)} onClick={() => openModal('Logout', 'Log out of this profile?')}>
              <span className="icon-circle"><LogOut size={18} /></span>
              {t('logout')}
            </div>
          </>
        )}
      </main>

      <section className="flip-debug" aria-label="Flip diagnostics">
        <label className="flip-debug-label">Flip durations (page: {page})</label>
        <textarea readOnly value={flipDiagnostics.join('\n')} rows={Math.max(flipDiagnostics.length, 2)} />
        <label className="flip-debug-label">
          <input type="checkbox" checked={showOverlay} onChange={(e) => setShowOverlay(e.target.checked)} />
          Show tile overlay
        </label>
      </section>

      {showOverlay && (
        <div className="overlay-grid" aria-hidden="true">
          {Array.from({ length: 6 }).map((_, r) => (
            Array.from({ length: 12 }).map((_, c) => (
              <div
                key={`cell-${r}-${c}`}
                className="overlay-cell"
                style={{ gridColumn: c + 1, gridRow: r + 1 }}
              >
                T-{c + 1}-{r + 1}
              </div>
            ))
          ))}
        </div>
      )}

      {showModal && (
        <div className="modal" role="dialog" aria-modal="true" onClick={() => setShowModal(false)}>
          <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
            <h3>{modalTitle}</h3>
            <p>{modalBody}</p>
            {modalTitle === 'Profile' && (
              <div className="theme-toggle" aria-label="Theme picker">
                <button className={theme === 'light' ? 'active' : ''} onClick={() => setTheme('light')}><Sun size={14} /> {t('light')}</button>
                <button className={theme === 'dark' ? 'active' : ''} onClick={() => setTheme('dark')}><MoonStar size={14} /> {t('dark')}</button>
                <button className={theme === 'system' ? 'active' : ''} onClick={() => setTheme('system')}><Monitor size={14} /> {t('system')}</button>
              </div>
            )}
            <button className="close-btn" onClick={() => setShowModal(false)}>{t('close')}</button>
          </div>
        </div>
      )}

      <footer className="footer">LUCE @ 2026  ALL RIGHTS RESERVED</footer>
    </div>
  )
}

export default App
