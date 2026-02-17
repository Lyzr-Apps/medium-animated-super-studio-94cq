'use client'

import { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import type { AIAgentResponse } from '@/lib/aiAgent'
import { useLyzrAgentEvents } from '@/lib/lyzrAgentEvents'
import { AgentActivityPanel } from '@/components/AgentActivityPanel'
import {
  FiHome,
  FiCompass,
  FiEdit3,
  FiUser,
  FiRefreshCw,
  FiBookmark,
  FiShare2,
  FiMoreHorizontal,
  FiSearch,
  FiX,
  FiChevronDown,
  FiTwitter,
  FiBell,
  FiHeart,
  FiClock,
  FiTrendingUp,
  FiCheck,
  FiCopy,
  FiChevronLeft,
  FiPlus,
  FiAlertCircle,
  FiLoader,
} from 'react-icons/fi'
import { HiOutlineSparkles, HiOutlineDocumentText } from 'react-icons/hi'
import { BiExpand } from 'react-icons/bi'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Separator } from '@/components/ui/separator'
import { Textarea } from '@/components/ui/textarea'
import { Input } from '@/components/ui/input'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'

// ── Agent IDs ──────────────────────────────────
const WRITING_ASSISTANT_ID = '69943d0e5dca99aa68ba4923'
const RECOMMENDATION_ID = '69943ce25dca99aa68ba4921'
const SOCIAL_SHARE_ID = '69943cfe1760060125c0956e'

// ── Types ──────────────────────────────────────
interface Recommendation {
  title: string
  excerpt: string
  topic: string
  author_name: string
  read_time: string
  clap_count: number
  relevance_reason: string
}

interface ArticleData {
  id: string
  title: string
  subtitle?: string
  excerpt: string
  topic: string
  author_name: string
  read_time: string
  clap_count: number
  date: string
  content: string
  relevance_reason?: string
}

// ── Safe JSON parser ──────────────────────────
function parseAgentResult(result: any): any {
  if (!result) return {}
  let parsed = result
  if (typeof parsed === 'string') {
    try {
      parsed = JSON.parse(parsed)
    } catch {
      return {}
    }
  }
  if (
    parsed?.result &&
    typeof parsed.result === 'object' &&
    !Array.isArray(parsed.result)
  ) {
    parsed = parsed.result
  }
  return parsed
}

// ── Markdown helpers ──────────────────────────
function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <strong key={i} className="font-semibold">
        {part}
      </strong>
    ) : (
      part
    )
  )
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### '))
          return (
            <h4 key={i} className="font-semibold text-sm mt-3 mb-1 font-serif">
              {line.slice(4)}
            </h4>
          )
        if (line.startsWith('## '))
          return (
            <h3 key={i} className="font-semibold text-base mt-3 mb-1 font-serif">
              {line.slice(3)}
            </h3>
          )
        if (line.startsWith('# '))
          return (
            <h2 key={i} className="font-bold text-lg mt-4 mb-2 font-serif">
              {line.slice(2)}
            </h2>
          )
        if (line.startsWith('- ') || line.startsWith('* '))
          return (
            <li key={i} className="ml-4 list-disc text-sm leading-relaxed">
              {formatInline(line.slice(2))}
            </li>
          )
        if (/^\d+\.\s/.test(line))
          return (
            <li key={i} className="ml-4 list-decimal text-sm leading-relaxed">
              {formatInline(line.replace(/^\d+\.\s/, ''))}
            </li>
          )
        if (!line.trim()) return <div key={i} className="h-1" />
        return (
          <p key={i} className="text-sm leading-relaxed">
            {formatInline(line)}
          </p>
        )
      })}
    </div>
  )
}

// ── Mock Articles ─────────────────────────────
const MOCK_ARTICLES: ArticleData[] = [
  {
    id: '1',
    title: 'The Architecture of Silence: How Minimalism Reshapes Creative Thinking',
    subtitle: 'In pursuit of less, we discover more',
    excerpt:
      'In a world drowning in noise, the most revolutionary act might be the deliberate pursuit of less. This essay explores the paradox of creative constraint.',
    topic: 'Design',
    author_name: 'Elena Marchetti',
    read_time: '8 min read',
    clap_count: 342,
    date: 'Feb 12, 2026',
    content:
      'The modern creative landscape is paradoxically cluttered. We live amid an unprecedented abundance of tools, platforms, and media, yet the most striking creative works of our era tend to share a common trait: restraint.\n\nMinimalism in design is not about absence. It is about the deliberate curation of presence. When Dieter Rams formulated his ten principles of good design, he was not advocating for emptiness but for intentionality. Each element that remains after the editing process carries greater weight, greater meaning.\n\n> "Perfection is achieved not when there is nothing more to add, but when there is nothing left to take away." -- Antoine de Saint-Exupery\n\nThe implications extend well beyond visual design. Writers who embrace concision often produce more powerful prose. Musicians who leave space between notes create tension and release that dense arrangements cannot match. Architects who resist the temptation to fill every square meter with function often create spaces that feel paradoxically more livable.\n\nConsider the Japanese concept of ma -- the meaningful void. In traditional Japanese aesthetics, the empty space is not a failure to fill but an active compositional choice. The pause in a piece of music, the white space on a page, the gap between buildings in a skyline: these are not absences but presences of a different kind.\n\nThe challenge for modern creators is not learning to do more. It is learning to do less with greater intention. In an economy that rewards output and visibility, the quiet act of removing, of saying no, of leaving well enough alone, becomes an act of creative courage.',
    relevance_reason: 'Based on your interest in Design and creative thinking',
  },
  {
    id: '2',
    title: 'Quantum Computing Is Not What You Think: A Practical Guide for the Curious',
    subtitle: 'Beyond the hype, the real story of qubits',
    excerpt:
      'Forget everything you have read about quantum supremacy. The real revolution is far more subtle and far more interesting than the headlines suggest.',
    topic: 'Technology',
    author_name: 'Dr. Samuel Chen',
    read_time: '12 min read',
    clap_count: 891,
    date: 'Feb 10, 2026',
    content:
      'The popular narrative around quantum computing is almost entirely wrong. Not wrong in the way that oversimplified science reporting is usually wrong, but wrong in a more fundamental sense: it misunderstands what quantum computers are actually good for.\n\nLet us start with what quantum computers will not do. They will not make your web browser faster. They will not render video games in higher resolution. They will not, in any meaningful near-term scenario, replace classical computers for everyday tasks.\n\nWhat they will do is solve certain classes of problems that are effectively impossible for classical computers. These include simulating molecular interactions for drug discovery, optimizing complex logistics networks, and breaking certain forms of encryption. The key word is "certain." Quantum advantage is not universal; it is specific.\n\nThe qubit, the fundamental unit of quantum information, exists in a state of superposition -- meaning it can represent both 0 and 1 simultaneously. But this is not the same as computing with both values at once. The real power comes from quantum entanglement and interference, which allow quantum algorithms to explore solution spaces in ways that classical algorithms cannot.\n\nThe practical implications are beginning to emerge. In pharmaceutical research, quantum simulations of protein folding could accelerate drug development timelines from years to months. In materials science, quantum models of atomic behavior could lead to new superconductors and battery chemistries.',
    relevance_reason: 'Trending in Technology',
  },
  {
    id: '3',
    title: 'The Last Bookshop in Buenos Aires: A Love Letter to Print',
    subtitle: 'Walking the cobblestone streets of San Telmo',
    excerpt:
      'Tucked behind a faded blue door on Calle Defensa, a seventy-year-old bookseller guards the last independent shop in the neighborhood.',
    topic: 'Culture',
    author_name: 'Maria Soledad Ruiz',
    read_time: '6 min read',
    clap_count: 528,
    date: 'Feb 9, 2026',
    content:
      'The bell above the door has not worked in twenty years, but Don Hector can hear you come in anyway. He knows the sound of the floorboards, he says. The third one from the left creaks differently depending on the weather.\n\nHis bookshop, Libreria El Pensador, has occupied this corner of San Telmo since 1954. In that time, Argentina has had twenty-three presidents, three currencies, and countless economic crises. The shop has survived them all, though not without scars.\n\n> "Books are the only honest things left in this country," Don Hector says, adjusting his reading glasses. "They do not change their story depending on who is in power."\n\nThe shelves are organized by a system only Don Hector understands. It is not alphabetical, not by genre, and certainly not by any modern cataloging standard. He calls it "emotional adjacency" -- books that feel like they belong together, regardless of their subject matter.\n\nOn a shelf near the window, a collection of Borges sits next to a guide to Argentine birds. Both, Don Hector explains, are about the act of seeing what others miss.',
    relevance_reason: 'Recommended based on Culture interests',
  },
  {
    id: '4',
    title: 'Dark Matter and the Structure of Everything We Cannot See',
    subtitle: 'The invisible scaffolding of the cosmos',
    excerpt:
      'Eighty-five percent of the matter in the universe is invisible, undetectable, and entirely mysterious. And it holds everything together.',
    topic: 'Science',
    author_name: 'Prof. Ananya Desai',
    read_time: '10 min read',
    clap_count: 714,
    date: 'Feb 8, 2026',
    content:
      'We live inside a mystery. The stars, the planets, the galaxies -- everything we can see -- accounts for only about fifteen percent of the matter in the universe. The rest is dark matter, a substance that does not emit, absorb, or reflect light, yet exerts gravitational influence on everything around it.\n\nDark matter is not merely a gap in our knowledge. It is the dominant form of matter in the cosmos, the invisible scaffolding around which galaxies form and cluster. Without it, the universe as we know it would not exist.\n\nThe evidence for dark matter comes from multiple independent observations. Galaxy rotation curves, gravitational lensing, the cosmic microwave background, and the large-scale structure of the universe all point to the same conclusion: there is far more matter out there than we can see.\n\nDespite decades of searching, we have never directly detected a dark matter particle. Underground detectors, particle accelerators, and satellite observatories have all come up empty. This is not for lack of trying -- it is because dark matter interacts with ordinary matter only through gravity, making it extraordinarily difficult to pin down.',
    relevance_reason: 'Trending in Science',
  },
  {
    id: '5',
    title: 'The Economics of Attention: Why Your Focus Is the Most Valuable Currency',
    subtitle: 'A new framework for the attention economy',
    excerpt:
      'In a post-scarcity information environment, the scarce resource is not data but the human capacity to process it.',
    topic: 'Business',
    author_name: 'James Whitmore',
    read_time: '7 min read',
    clap_count: 456,
    date: 'Feb 7, 2026',
    content:
      'Every morning, before you have had your first cup of coffee, dozens of companies are competing for your attention. Your phone buzzes with notifications. Your inbox fills with newsletters. Your social feeds refresh with algorithmically curated content. Each of these is a bid for the most valuable resource in the modern economy: your focus.\n\nThe attention economy is not new as a concept -- Herbert Simon coined the term in 1971 -- but it has reached a new level of sophistication and consequence. The tools for capturing attention have become extraordinarily powerful, while the human capacity for sustained focus has, if anything, diminished.\n\nThe implications are profound. When attention becomes currency, the incentive structures of entire industries shift. Content is not created to inform or enlighten but to capture and retain eyeballs. The measure of success is not quality but engagement. And engagement, as we have learned, is most easily driven by outrage, novelty, and emotional manipulation.',
    relevance_reason: 'Popular in Business',
  },
  {
    id: '6',
    title: 'Typography as Architecture: Building Meaning Through Letterforms',
    subtitle: 'The invisible art of reading',
    excerpt:
      'Every typeface is an argument. Every font choice is a decision about how ideas should feel before they are even understood.',
    topic: 'Design',
    author_name: 'Tomas Lindqvist',
    read_time: '9 min read',
    clap_count: 267,
    date: 'Feb 6, 2026',
    content:
      'When you read these words, you are not merely processing their meaning. You are also absorbing their shape, their weight, their rhythm on the page. Typography is the architecture of language, the built environment through which ideas travel from one mind to another.\n\nThe choice of typeface is never neutral. A serif font carries associations of tradition, authority, and longevity. A sans-serif signals modernity, clarity, and efficiency. A handwritten face suggests intimacy, authenticity, and human imperfection. These associations are not arbitrary; they are the accumulated sediment of centuries of reading culture.\n\nConsider the difference between reading a legal brief set in Times New Roman and the same text set in Comic Sans. The words are identical, but the experience is not. The first feels authoritative and serious; the second feels casual and unreliable. The typeface has changed the meaning without changing a single word.',
    relevance_reason: 'Based on your interest in Design',
  },
]

const TOPIC_FILTERS = [
  'For You',
  'Technology',
  'Design',
  'Culture',
  'Science',
  'Business',
]

const TRENDING_TOPICS = [
  { name: 'Artificial Intelligence', count: 2430 },
  { name: 'Climate Science', count: 1870 },
  { name: 'Remote Work', count: 1540 },
  { name: 'Neuroscience', count: 1320 },
  { name: 'Web3', count: 1180 },
  { name: 'Minimalism', count: 1050 },
  { name: 'Book Reviews', count: 940 },
  { name: 'Photography', count: 870 },
]

const USER_PROFILE = {
  name: 'Alexandra Winters',
  bio: 'Writer, reader, thinker. Exploring the intersections of technology, culture, and human experience. Based in Brooklyn.',
  followers: 1247,
  following: 384,
  articles: 23,
  totalReads: 48200,
  totalClaps: 6840,
}

const SAMPLE_RECOMMENDATIONS: Recommendation[] = [
  {
    title: 'Neural Networks and the Art of Forgetting',
    excerpt:
      'Why the most advanced AI systems need to learn what to discard, not just what to remember.',
    topic: 'Technology',
    author_name: 'Dr. Wei Zhang',
    read_time: '11 min read',
    clap_count: 623,
    relevance_reason: 'Based on your reading history in Technology',
  },
  {
    title: 'The Geometry of Good Coffee',
    excerpt:
      'How the shape of your cup, the grind of your beans, and the angle of your pour create the perfect extraction.',
    topic: 'Culture',
    author_name: 'Sofia Benedetti',
    read_time: '5 min read',
    clap_count: 412,
    relevance_reason: 'Trending in Culture',
  },
  {
    title: 'Rebuilding Trust in Institutions: A Design Challenge',
    excerpt:
      'What if we approached civic trust the way designers approach user experience?',
    topic: 'Design',
    author_name: 'Marcus Oyelaran',
    read_time: '8 min read',
    clap_count: 289,
    relevance_reason: 'Staff Pick in Design',
  },
  {
    title: 'The Quiet Revolution in Battery Chemistry',
    excerpt:
      'Solid-state batteries are about to change everything from phones to power grids.',
    topic: 'Science',
    author_name: 'Dr. Lin Takahashi',
    read_time: '9 min read',
    clap_count: 534,
    relevance_reason: 'Trending in Science',
  },
  {
    title: 'Subscription Fatigue and the Future of Media',
    excerpt:
      'Consumers are reaching a breaking point. What comes after the subscription era?',
    topic: 'Business',
    author_name: 'Rachel Kim',
    read_time: '6 min read',
    clap_count: 378,
    relevance_reason: 'Popular in Business',
  },
]

// ══════════════════════════════════════════════
// INLINE COMPONENTS
// ══════════════════════════════════════════════

// ── Header ────────────────────────────────────
function SiteHeader({
  currentPage,
  setCurrentPage,
  searchOpen,
  setSearchOpen,
}: {
  currentPage: string
  setCurrentPage: (
    p: 'home' | 'discover' | 'write' | 'article' | 'profile'
  ) => void
  searchOpen: boolean
  setSearchOpen: (v: boolean) => void
}) {
  const navItems: {
    key: 'home' | 'discover' | 'write'
    label: string
    icon: React.ReactNode
  }[] = [
    { key: 'home', label: 'Home', icon: <FiHome className="w-4 h-4" /> },
    {
      key: 'discover',
      label: 'Discover',
      icon: <FiCompass className="w-4 h-4" />,
    },
    { key: 'write', label: 'Write', icon: <FiEdit3 className="w-4 h-4" /> },
  ]

  return (
    <header className="sticky top-0 z-40 h-16 bg-card border-b flex items-center px-6">
      <div className="flex items-center justify-between w-full max-w-6xl mx-auto">
        <button
          onClick={() => setCurrentPage('home')}
          className="font-serif font-bold text-2xl tracking-tight text-foreground hover:opacity-80 transition-opacity"
        >
          Muse
        </button>

        <nav className="hidden md:flex items-center gap-1">
          {navItems.map((item) => (
            <button
              key={item.key}
              onClick={() => setCurrentPage(item.key)}
              className={`flex items-center gap-2 px-4 py-2 text-sm transition-all ${currentPage === item.key ? 'font-bold border-b-2 border-[hsl(0,80%,45%)] text-foreground' : 'text-muted-foreground hover:text-foreground'}`}
            >
              {item.icon}
              {item.label}
            </button>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          {searchOpen ? (
            <div className="flex items-center border bg-card">
              <FiSearch className="w-4 h-4 ml-3 text-muted-foreground" />
              <Input
                placeholder="Search Muse..."
                className="border-0 w-48 focus-visible:ring-0"
                autoFocus
              />
              <button
                onClick={() => setSearchOpen(false)}
                className="p-2 text-muted-foreground hover:text-foreground"
              >
                <FiX className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              onClick={() => setSearchOpen(true)}
              className="p-2 text-muted-foreground hover:text-foreground transition-colors"
            >
              <FiSearch className="w-5 h-5" />
            </button>
          )}
          <button className="p-2 text-muted-foreground hover:text-foreground transition-colors relative">
            <FiBell className="w-5 h-5" />
            <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-[hsl(0,80%,45%)] rounded-full" />
          </button>
          <button
            onClick={() => setCurrentPage('profile')}
            className="w-8 h-8 bg-muted border flex items-center justify-center text-xs font-medium text-muted-foreground hover:bg-secondary transition-colors"
          >
            AW
          </button>
        </div>
      </div>

      {/* Mobile nav */}
      <div className="fixed bottom-0 left-0 right-0 z-50 bg-card border-t flex md:hidden items-center justify-around py-2">
        {navItems.map((item) => (
          <button
            key={item.key}
            onClick={() => setCurrentPage(item.key)}
            className={`flex flex-col items-center gap-1 p-2 text-xs ${currentPage === item.key ? 'text-foreground font-bold' : 'text-muted-foreground'}`}
          >
            {item.icon}
            {item.label}
          </button>
        ))}
        <button
          onClick={() => setCurrentPage('profile')}
          className={`flex flex-col items-center gap-1 p-2 text-xs ${currentPage === 'profile' ? 'text-foreground font-bold' : 'text-muted-foreground'}`}
        >
          <FiUser className="w-4 h-4" />
          Profile
        </button>
      </div>
    </header>
  )
}

// ── Article Card ──────────────────────────────
function FeedArticleCard({
  article,
  index,
  onClick,
}: {
  article: Recommendation | ArticleData
  index: number
  onClick: () => void
}) {
  const title = (article as any)?.title ?? 'Untitled'
  const excerpt = (article as any)?.excerpt ?? ''
  const authorName = (article as any)?.author_name ?? 'Unknown'
  const readTime = (article as any)?.read_time ?? ''
  const clapCount = (article as any)?.clap_count ?? 0
  const topic = (article as any)?.topic ?? ''
  const date = (article as any)?.date ?? ''

  return (
    <button
      onClick={onClick}
      className="w-full text-left border bg-card p-5 flex gap-5 hover:bg-secondary/30 transition-colors opacity-0"
      style={{
        animationDelay: `${index * 80}ms`,
        animationName: 'fadeSlideUp',
        animationDuration: '0.4s',
        animationTimingFunction: 'ease-out',
        animationFillMode: 'forwards',
      }}
    >
      <div className="flex-1 min-w-0">
        <h3 className="font-serif font-bold text-lg tracking-tight text-foreground leading-snug line-clamp-2">
          {title}
        </h3>
        <p className="text-muted-foreground text-sm mt-1.5 line-clamp-2 leading-relaxed">
          {excerpt}
        </p>
        <div className="flex items-center gap-3 mt-3 text-xs text-muted-foreground flex-wrap">
          <div className="w-5 h-5 bg-muted border flex items-center justify-center text-[10px] font-medium flex-shrink-0">
            {authorName.charAt(0)}
          </div>
          <span className="font-medium text-foreground">{authorName}</span>
          {date && <span>{date}</span>}
          <span className="flex items-center gap-1">
            <FiClock className="w-3 h-3" /> {readTime}
          </span>
          <span className="flex items-center gap-1">
            <FiHeart className="w-3 h-3" /> {clapCount}
          </span>
          {topic && (
            <Badge variant="secondary" className="text-[10px] font-normal">
              {topic}
            </Badge>
          )}
        </div>
      </div>
      <div className="w-28 h-20 bg-muted border flex-shrink-0 hidden sm:block" />
    </button>
  )
}

// ── Skeleton Card ─────────────────────────────
function SkeletonCard() {
  return (
    <div className="border bg-card p-5 flex gap-5">
      <div className="flex-1 space-y-3">
        <Skeleton className="h-5 w-4/5" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-2/3" />
        <div className="flex gap-3 mt-3">
          <Skeleton className="h-5 w-5" />
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-4 w-16" />
        </div>
      </div>
      <Skeleton className="w-28 h-20 flex-shrink-0 hidden sm:block" />
    </div>
  )
}

// ── Home Feed ─────────────────────────────────
function HomeFeed({
  recommendations,
  isLoadingRecs,
  activeFilter,
  setActiveFilter,
  onRefresh,
  onArticleClick,
  showSampleData,
  errorMessage,
}: {
  recommendations: Recommendation[]
  isLoadingRecs: boolean
  activeFilter: string
  setActiveFilter: (f: string) => void
  onRefresh: (filter: string) => void
  onArticleClick: (article: ArticleData | Recommendation) => void
  showSampleData: boolean
  errorMessage: string
}) {
  const featuredArticle = MOCK_ARTICLES[0]
  const displayRecs =
    recommendations.length > 0
      ? recommendations
      : showSampleData
        ? SAMPLE_RECOMMENDATIONS
        : []

  return (
    <div className="max-w-[720px] mx-auto px-4 py-8 pb-20 md:pb-8">
      {/* Featured Article */}
      <button
        onClick={() => onArticleClick(featuredArticle)}
        className="w-full text-left border bg-card mb-8 hover:bg-secondary/20 transition-colors opacity-0"
        style={{
          animationName: 'fadeSlideUp',
          animationDuration: '0.5s',
          animationTimingFunction: 'ease-out',
          animationFillMode: 'forwards',
        }}
      >
        <div className="aspect-video bg-muted border-b w-full" />
        <div className="p-6">
          <Badge variant="secondary" className="mb-3 text-xs font-normal">
            {featuredArticle.topic}
          </Badge>
          <h2 className="font-serif font-bold text-3xl tracking-tight text-foreground leading-tight">
            {featuredArticle.title}
          </h2>
          <p className="text-muted-foreground mt-2 leading-relaxed">
            {featuredArticle.excerpt}
          </p>
          <div className="flex items-center gap-3 mt-4 text-sm text-muted-foreground">
            <div className="w-8 h-8 bg-muted border flex items-center justify-center text-xs font-medium">
              {featuredArticle.author_name.charAt(0)}
            </div>
            <div>
              <span className="font-medium text-foreground">
                {featuredArticle.author_name}
              </span>
              <span className="mx-2">--</span>
              <span>{featuredArticle.date}</span>
            </div>
            <Badge variant="outline" className="ml-auto text-xs">
              <FiClock className="w-3 h-3 mr-1" /> {featuredArticle.read_time}
            </Badge>
          </div>
        </div>
      </button>

      {/* Topic Filters */}
      <div className="flex items-center gap-2 overflow-x-auto pb-4 mb-6">
        {TOPIC_FILTERS.map((topic) => (
          <button
            key={topic}
            onClick={() => {
              setActiveFilter(topic)
              onRefresh(topic)
            }}
            className={`px-4 py-1.5 text-sm font-medium whitespace-nowrap border transition-colors ${activeFilter === topic ? 'bg-primary text-primary-foreground border-primary' : 'bg-secondary text-secondary-foreground border-border hover:bg-muted'}`}
          >
            {topic}
          </button>
        ))}
      </div>

      {/* Feed Header */}
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-serif font-bold text-xl tracking-tight">
          {activeFilter}
        </h3>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => onRefresh(activeFilter)}
          disabled={isLoadingRecs}
          className="text-muted-foreground"
        >
          <FiRefreshCw
            className={`w-4 h-4 mr-1.5 ${isLoadingRecs ? 'animate-spin' : ''}`}
          />
          Refresh
        </Button>
      </div>

      {/* Error */}
      {errorMessage && (
        <div className="flex items-center gap-2 p-3 border bg-card mb-4 text-sm text-muted-foreground">
          <FiAlertCircle className="w-4 h-4 text-[hsl(0,80%,45%)] flex-shrink-0" />
          {errorMessage}
        </div>
      )}

      {/* Article List */}
      {isLoadingRecs ? (
        <div className="space-y-4">
          {[0, 1, 2, 3].map((i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      ) : displayRecs.length > 0 ? (
        <div className="space-y-4">
          {displayRecs.map((rec, i) => (
            <div key={`${rec?.title ?? i}-${i}`}>
              <FeedArticleCard
                article={rec}
                index={i}
                onClick={() =>
                  onArticleClick({
                    id: `rec-${i}`,
                    title: rec?.title ?? 'Untitled',
                    excerpt: rec?.excerpt ?? '',
                    topic: rec?.topic ?? '',
                    author_name: rec?.author_name ?? 'Unknown',
                    read_time: rec?.read_time ?? '',
                    clap_count: rec?.clap_count ?? 0,
                    date: 'Feb 2026',
                    content: `${rec?.excerpt ?? ''}\n\nThis article explores the topic of ${rec?.topic ?? 'general interest'} in depth. ${rec?.relevance_reason ?? ''}.\n\nThe full content would appear here in a production environment, featuring detailed analysis, expert perspectives, and actionable insights for readers interested in ${(rec?.topic ?? 'this subject').toLowerCase()}.`,
                    relevance_reason: rec?.relevance_reason ?? '',
                  })
                }
              />
              {rec?.relevance_reason ? (
                <div className="text-xs text-muted-foreground pl-1 mt-1 flex items-center gap-1">
                  <HiOutlineSparkles className="w-3 h-3" />
                  {rec.relevance_reason}
                </div>
              ) : null}
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-16 border bg-card">
          <HiOutlineDocumentText className="w-10 h-10 mx-auto text-muted-foreground mb-3" />
          <p className="text-muted-foreground text-sm">
            Your personalized feed is empty.
          </p>
          <p className="text-muted-foreground text-xs mt-1">
            Click Refresh or toggle Sample Data to see recommendations.
          </p>
        </div>
      )}
    </div>
  )
}

// ── Article View ──────────────────────────────
function ArticleView({
  article,
  onBack,
  onGenerateTweet,
  isGeneratingTweet,
}: {
  article: ArticleData
  onBack: () => void
  onGenerateTweet: () => void
  isGeneratingTweet: boolean
}) {
  const [progress, setProgress] = useState(0)
  const [claps, setClaps] = useState(article?.clap_count ?? 0)
  const [bookmarked, setBookmarked] = useState(false)
  const [clapAnimating, setClapAnimating] = useState(false)
  const contentRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleScroll = () => {
      if (!contentRef.current) return
      const el = contentRef.current
      const rect = el.getBoundingClientRect()
      const scrolled = Math.max(0, -rect.top)
      const total = el.scrollHeight - window.innerHeight
      const pct =
        total > 0 ? Math.min(100, (scrolled / total) * 100) : 0
      setProgress(pct)
    }
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  const handleClap = () => {
    setClaps((prev) => prev + 1)
    setClapAnimating(true)
    setTimeout(() => setClapAnimating(false), 300)
  }

  const contentParagraphs = (article?.content ?? '')
    .split('\n')
    .filter(Boolean)

  return (
    <div ref={contentRef}>
      {/* Progress Bar */}
      <div className="fixed top-16 left-0 right-0 z-30 h-0.5 bg-muted">
        <div
          className="h-full bg-[hsl(0,80%,45%)] transition-all duration-150"
          style={{ width: `${progress}%` }}
        />
      </div>

      <div className="max-w-[680px] mx-auto px-4 py-8 pb-20 md:pb-8">
        {/* Back */}
        <button
          onClick={onBack}
          className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-6 transition-colors"
        >
          <FiChevronLeft className="w-4 h-4" /> Back
        </button>

        {/* Hero Image */}
        <div className="aspect-video bg-muted border mb-8 w-full" />

        {/* Header */}
        <h1 className="font-serif font-bold text-4xl tracking-tight text-foreground leading-tight">
          {article?.title ?? 'Untitled'}
        </h1>
        {article?.subtitle && (
          <p className="text-xl text-muted-foreground mt-2">
            {article.subtitle}
          </p>
        )}

        <div className="flex items-center gap-4 mt-6 mb-8 pb-8 border-b">
          <div className="w-10 h-10 bg-muted border flex items-center justify-center text-sm font-medium">
            {(article?.author_name ?? 'A').charAt(0)}
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-3">
              <span className="font-medium text-foreground">
                {article?.author_name ?? 'Unknown'}
              </span>
              <Button
                variant="outline"
                size="sm"
                className="text-xs h-7 px-3"
              >
                Follow
              </Button>
            </div>
            <div className="text-xs text-muted-foreground mt-0.5">
              {article?.date ?? ''} -- {article?.read_time ?? ''}
            </div>
          </div>
        </div>

        {/* Action Bar */}
        <div className="flex items-center gap-2 mb-8 pb-4 border-b">
          <button
            onClick={handleClap}
            className="flex items-center gap-1.5 px-3 py-1.5 text-sm text-muted-foreground hover:text-[hsl(0,80%,45%)] transition-all"
            style={{
              transform: clapAnimating ? 'scale(1.15)' : 'scale(1)',
              transition: 'transform 0.2s ease-out',
            }}
          >
            <FiHeart className="w-4 h-4" />
            {claps}
          </button>
          <button
            onClick={() => setBookmarked(!bookmarked)}
            className={`p-1.5 text-sm transition-colors ${bookmarked ? 'text-foreground' : 'text-muted-foreground hover:text-foreground'}`}
          >
            <FiBookmark className="w-4 h-4" />
          </button>
          <Separator orientation="vertical" className="h-5 mx-1" />
          <Button
            variant="ghost"
            size="sm"
            onClick={onGenerateTweet}
            disabled={isGeneratingTweet}
            className="text-muted-foreground text-xs"
          >
            {isGeneratingTweet ? (
              <>
                <FiLoader className="w-3.5 h-3.5 mr-1.5 animate-spin" />{' '}
                Generating...
              </>
            ) : (
              <>
                <FiShare2 className="w-3.5 h-3.5 mr-1.5" /> Share
              </>
            )}
          </Button>
        </div>

        {/* Content */}
        <div className="space-y-5 leading-relaxed text-base">
          {contentParagraphs.map((para, i) => {
            if (para.startsWith('> ')) {
              return (
                <blockquote
                  key={i}
                  className="border-l-4 border-[hsl(0,80%,45%)] pl-5 italic text-muted-foreground my-6"
                >
                  {para.slice(2)}
                </blockquote>
              )
            }
            if (para.startsWith('### ')) {
              return (
                <h4
                  key={i}
                  className="font-serif font-bold text-xl tracking-tight mt-8 mb-3"
                >
                  {para.slice(4)}
                </h4>
              )
            }
            if (para.startsWith('## ')) {
              return (
                <h3
                  key={i}
                  className="font-serif font-bold text-2xl tracking-tight mt-8 mb-3"
                >
                  {para.slice(3)}
                </h3>
              )
            }
            return (
              <p key={i} className="leading-relaxed text-foreground">
                {formatInline(para)}
              </p>
            )
          })}
        </div>

        {/* Recommended Next */}
        <Separator className="my-12" />
        <h3 className="font-serif font-bold text-xl tracking-tight mb-6">
          Recommended Next
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {MOCK_ARTICLES.slice(1, 4).map((a) => (
            <div
              key={a.id}
              className="border bg-card p-4 hover:bg-secondary/30 transition-colors cursor-pointer"
            >
              <div className="aspect-video bg-muted border mb-3 w-full" />
              <h4 className="font-serif font-bold text-sm tracking-tight line-clamp-2">
                {a.title}
              </h4>
              <p className="text-xs text-muted-foreground mt-1">
                {a.author_name} -- {a.read_time}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

// ── Write / Editor ────────────────────────────
function WriteEditor({
  editorTitle,
  setEditorTitle,
  editorSubtitle,
  setEditorSubtitle,
  editorContent,
  setEditorContent,
  onAIAssist,
  isAssisting,
  assistAction,
  onPublish,
}: {
  editorTitle: string
  setEditorTitle: (v: string) => void
  editorSubtitle: string
  setEditorSubtitle: (v: string) => void
  editorContent: string
  setEditorContent: (v: string) => void
  onAIAssist: (
    action: string,
    text: string,
    start: number,
    end: number
  ) => void
  isAssisting: boolean
  assistAction: string
  onPublish: () => void
}) {
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const [selection, setSelection] = useState<{
    text: string
    start: number
    end: number
  } | null>(null)
  const [showAIMenu, setShowAIMenu] = useState(false)
  const [publishSuccess, setPublishSuccess] = useState(false)

  const wordCount = useMemo(() => {
    const words = editorContent.trim().split(/\s+/).filter(Boolean)
    return words.length
  }, [editorContent])

  const handleSelect = useCallback(() => {
    const textarea = textareaRef.current
    if (!textarea) return
    const start = textarea.selectionStart
    const end = textarea.selectionEnd
    if (start !== end) {
      const text = editorContent.slice(start, end)
      setSelection({ text, start, end })
      setShowAIMenu(true)
    } else {
      setShowAIMenu(false)
      setSelection(null)
    }
  }, [editorContent])

  const handleAIAction = useCallback(
    (action: string) => {
      if (!selection) return
      setShowAIMenu(false)
      onAIAssist(action, selection.text, selection.start, selection.end)
    },
    [selection, onAIAssist]
  )

  const handlePublish = useCallback(() => {
    setPublishSuccess(true)
    onPublish()
    setTimeout(() => setPublishSuccess(false), 3000)
  }, [onPublish])

  return (
    <div className="max-w-[720px] mx-auto px-4 py-8 pb-20 md:pb-8">
      {/* Toolbar */}
      <div className="flex items-center justify-between mb-8 pb-4 border-b">
        <div className="flex items-center gap-3 text-sm text-muted-foreground">
          <HiOutlineDocumentText className="w-4 h-4" />
          <span>{wordCount} words</span>
          {editorContent.length > 0 && (
            <span>
              -- {Math.max(1, Math.ceil(wordCount / 250))} min read
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {publishSuccess && (
            <span
              className="text-sm text-[hsl(0,80%,45%)] flex items-center gap-1 opacity-0"
              style={{
                animationName: 'fadeSlideUp',
                animationDuration: '0.3s',
                animationTimingFunction: 'ease-out',
                animationFillMode: 'forwards',
              }}
            >
              <FiCheck className="w-4 h-4" /> Published!
            </span>
          )}
          <Button
            onClick={handlePublish}
            disabled={!editorTitle.trim() || !editorContent.trim()}
            className="bg-[hsl(0,80%,45%)] text-white hover:bg-[hsl(0,80%,38%)]"
          >
            Publish
          </Button>
        </div>
      </div>

      {/* Title */}
      <input
        type="text"
        value={editorTitle}
        onChange={(e) => setEditorTitle(e.target.value)}
        placeholder="Title"
        className="w-full font-serif text-4xl font-bold tracking-tight bg-transparent border-0 outline-none placeholder:text-muted-foreground/40 mb-3"
      />

      {/* Subtitle */}
      <input
        type="text"
        value={editorSubtitle}
        onChange={(e) => setEditorSubtitle(e.target.value)}
        placeholder="Tell your story..."
        className="w-full text-xl text-muted-foreground bg-transparent border-0 outline-none placeholder:text-muted-foreground/30 mb-8"
      />

      {/* AI Assist Bar */}
      {(showAIMenu || isAssisting) && selection && (
        <div
          className="mb-4 p-3 border bg-card flex items-center gap-2 flex-wrap opacity-0"
          style={{
            animationName: 'fadeSlideUp',
            animationDuration: '0.2s',
            animationTimingFunction: 'ease-out',
            animationFillMode: 'forwards',
          }}
        >
          {isAssisting ? (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <FiLoader className="w-4 h-4 animate-spin" />
              <span>
                Enhancing with AI ({assistAction})...
              </span>
            </div>
          ) : (
            <>
              <HiOutlineSparkles className="w-4 h-4 text-[hsl(0,80%,45%)]" />
              <span className="text-sm font-medium mr-2">AI Assist</span>
              {['Improve', 'Expand', 'Summarize', 'Rephrase'].map(
                (action) => (
                  <Button
                    key={action}
                    variant="outline"
                    size="sm"
                    className="text-xs h-7"
                    onClick={() => handleAIAction(action.toLowerCase())}
                  >
                    {action === 'Expand' && (
                      <BiExpand className="w-3 h-3 mr-1" />
                    )}
                    {action}
                  </Button>
                )
              )}
              <button
                onClick={() => {
                  setShowAIMenu(false)
                  setSelection(null)
                }}
                className="ml-auto p-1 text-muted-foreground hover:text-foreground"
              >
                <FiX className="w-3.5 h-3.5" />
              </button>
            </>
          )}
        </div>
      )}

      {/* Content */}
      <textarea
        ref={textareaRef}
        value={editorContent}
        onChange={(e) => setEditorContent(e.target.value)}
        onSelect={handleSelect}
        placeholder="Start writing..."
        className="w-full min-h-[400px] bg-transparent border-0 outline-none resize-none leading-relaxed text-base placeholder:text-muted-foreground/30"
      />
    </div>
  )
}

// ── Discover Page ─────────────────────────────
function DiscoverPage({
  onArticleClick,
}: {
  onArticleClick: (article: ArticleData) => void
}) {
  const [activeTab, setActiveTab] = useState<
    'trending' | 'latest' | 'staffpicks'
  >('trending')

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 pb-20 md:pb-8">
      <h2 className="font-serif font-bold text-3xl tracking-tight mb-8">
        Discover
      </h2>

      {/* Trending Topics */}
      <div className="mb-8">
        <h3 className="font-serif font-bold text-lg tracking-tight mb-4">
          Trending Topics
        </h3>
        <div className="flex gap-3 overflow-x-auto pb-3">
          {TRENDING_TOPICS.map((topic) => (
            <div
              key={topic.name}
              className="border bg-card p-4 min-w-[180px] flex-shrink-0 hover:bg-secondary/30 transition-colors cursor-pointer"
            >
              <p className="font-medium text-sm">{topic.name}</p>
              <p className="text-xs text-muted-foreground mt-1">
                {topic.count.toLocaleString()} articles
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-6 border-b">
        {(
          [
            {
              key: 'trending' as const,
              label: 'Trending',
              icon: <FiTrendingUp className="w-4 h-4" />,
            },
            {
              key: 'latest' as const,
              label: 'Latest',
              icon: <FiClock className="w-4 h-4" />,
            },
            {
              key: 'staffpicks' as const,
              label: 'Staff Picks',
              icon: <HiOutlineSparkles className="w-4 h-4" />,
            },
          ] as const
        ).map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`flex items-center gap-2 px-4 py-2.5 text-sm transition-all border-b-2 -mb-px ${activeTab === tab.key ? 'border-[hsl(0,80%,45%)] font-bold text-foreground' : 'border-transparent text-muted-foreground hover:text-foreground'}`}
          >
            {tab.icon}
            {tab.label}
          </button>
        ))}
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {MOCK_ARTICLES.map((article, i) => (
          <button
            key={article.id}
            onClick={() => onArticleClick(article)}
            className="text-left border bg-card hover:bg-secondary/30 transition-colors opacity-0"
            style={{
              animationDelay: `${i * 80}ms`,
              animationName: 'fadeSlideUp',
              animationDuration: '0.4s',
              animationTimingFunction: 'ease-out',
              animationFillMode: 'forwards',
            }}
          >
            <div className="aspect-video bg-muted border-b w-full" />
            <div className="p-4">
              <Badge
                variant="secondary"
                className="text-[10px] font-normal mb-2"
              >
                {article.topic}
              </Badge>
              <h3 className="font-serif font-bold text-base tracking-tight line-clamp-2 leading-snug">
                {article.title}
              </h3>
              <p className="text-muted-foreground text-sm mt-1.5 line-clamp-2">
                {article.excerpt}
              </p>
              <div className="flex items-center gap-2 mt-3 text-xs text-muted-foreground">
                <div className="w-5 h-5 bg-muted border flex items-center justify-center text-[10px] font-medium flex-shrink-0">
                  {article.author_name.charAt(0)}
                </div>
                <span className="font-medium text-foreground">
                  {article.author_name}
                </span>
                <span>--</span>
                <span>{article.read_time}</span>
              </div>
            </div>
          </button>
        ))}
      </div>
    </div>
  )
}

// ── Profile Page ──────────────────────────────
function ProfilePage({
  onArticleClick,
}: {
  onArticleClick: (article: ArticleData) => void
}) {
  const [activeTab, setActiveTab] = useState<
    'published' | 'drafts' | 'reading'
  >('published')

  return (
    <div className="max-w-[720px] mx-auto px-4 py-8 pb-20 md:pb-8">
      {/* Profile Header */}
      <div className="text-center mb-8 pb-8 border-b">
        <div className="w-20 h-20 bg-muted border mx-auto flex items-center justify-center text-2xl font-serif font-bold text-muted-foreground mb-4">
          AW
        </div>
        <h2 className="font-serif font-bold text-2xl tracking-tight">
          {USER_PROFILE.name}
        </h2>
        <p className="text-muted-foreground text-sm mt-2 max-w-md mx-auto leading-relaxed">
          {USER_PROFILE.bio}
        </p>
        <div className="flex items-center justify-center gap-4 mt-4 text-sm text-muted-foreground">
          <span>
            <strong className="text-foreground">
              {USER_PROFILE.followers.toLocaleString()}
            </strong>{' '}
            Followers
          </span>
          <span>
            <strong className="text-foreground">
              {USER_PROFILE.following}
            </strong>{' '}
            Following
          </span>
        </div>
        <Button variant="outline" size="sm" className="mt-4 text-xs">
          Edit Profile
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4 mb-8">
        {[
          { label: 'Published', value: USER_PROFILE.articles },
          {
            label: 'Total Reads',
            value: USER_PROFILE.totalReads.toLocaleString(),
          },
          {
            label: 'Total Claps',
            value: USER_PROFILE.totalClaps.toLocaleString(),
          },
        ].map((stat) => (
          <div key={stat.label} className="border bg-card p-4 text-center">
            <p className="font-serif font-bold text-2xl tracking-tight text-foreground">
              {stat.value}
            </p>
            <p className="text-xs text-muted-foreground mt-1">{stat.label}</p>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-6 border-b">
        {(
          [
            { key: 'published' as const, label: 'Published' },
            { key: 'drafts' as const, label: 'Drafts' },
            { key: 'reading' as const, label: 'Reading List' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`px-4 py-2.5 text-sm transition-all border-b-2 -mb-px ${activeTab === tab.key ? 'border-[hsl(0,80%,45%)] font-bold text-foreground' : 'border-transparent text-muted-foreground hover:text-foreground'}`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {activeTab === 'published' && (
        <div className="space-y-4">
          {MOCK_ARTICLES.slice(0, 4).map((article, i) => (
            <FeedArticleCard
              key={article.id}
              article={article}
              index={i}
              onClick={() => onArticleClick(article)}
            />
          ))}
        </div>
      )}
      {activeTab === 'drafts' && (
        <div className="text-center py-16 border bg-card">
          <FiEdit3 className="w-8 h-8 mx-auto text-muted-foreground mb-3" />
          <p className="text-muted-foreground text-sm">No drafts yet.</p>
          <p className="text-muted-foreground text-xs mt-1">
            Start writing to save your first draft.
          </p>
        </div>
      )}
      {activeTab === 'reading' && (
        <div className="space-y-4">
          {MOCK_ARTICLES.slice(2, 5).map((article, i) => (
            <FeedArticleCard
              key={article.id}
              article={article}
              index={i}
              onClick={() => onArticleClick(article)}
            />
          ))}
        </div>
      )}
    </div>
  )
}

// ── Agent Status Panel ────────────────────────
function AgentStatusFooter({
  activeAgentId,
  showActivityPanel,
  setShowActivityPanel,
  agentActivity,
}: {
  activeAgentId: string | null
  showActivityPanel: boolean
  setShowActivityPanel: (v: boolean) => void
  agentActivity: any
}) {
  const agents = [
    {
      id: RECOMMENDATION_ID,
      name: 'Recommendation Agent',
      desc: 'Personalized feed',
    },
    {
      id: WRITING_ASSISTANT_ID,
      name: 'Writing Assistant',
      desc: 'AI text enhancement',
    },
    {
      id: SOCIAL_SHARE_ID,
      name: 'Social Share Agent',
      desc: 'Tweet generation',
    },
  ]

  return (
    <div className="border bg-card">
      <button
        onClick={() => setShowActivityPanel(!showActivityPanel)}
        className="w-full flex items-center justify-between p-3 hover:bg-secondary/30 transition-colors"
      >
        <div className="flex items-center gap-2">
          <HiOutlineSparkles className="w-4 h-4 text-[hsl(0,80%,45%)]" />
          <span className="text-xs font-medium">AI Agents</span>
        </div>
        <FiChevronDown
          className={`w-3.5 h-3.5 text-muted-foreground transition-transform ${showActivityPanel ? 'rotate-180' : ''}`}
        />
      </button>
      {showActivityPanel && (
        <div className="border-t px-3 py-2 space-y-1.5">
          {agents.map((agent) => (
            <div key={agent.id} className="flex items-center gap-2 py-1">
              <div
                className={`w-1.5 h-1.5 flex-shrink-0 ${activeAgentId === agent.id ? 'bg-[hsl(0,80%,45%)] animate-pulse' : 'bg-muted-foreground/30'}`}
              />
              <div className="flex-1 min-w-0">
                <p className="text-[11px] font-medium truncate">
                  {agent.name}
                </p>
                <p className="text-[10px] text-muted-foreground">
                  {agent.desc}
                </p>
              </div>
              {activeAgentId === agent.id && (
                <Badge variant="outline" className="text-[10px] h-4 px-1.5">
                  Active
                </Badge>
              )}
            </div>
          ))}
          <Separator className="my-1.5" />
          <div className="max-h-60 overflow-y-auto">
            <AgentActivityPanel
              {...agentActivity}
              className="border-0 shadow-none bg-transparent"
            />
          </div>
        </div>
      )}
    </div>
  )
}

// ══════════════════════════════════════════════
// MAIN PAGE COMPONENT
// ══════════════════════════════════════════════

export default function Page() {
  // ── Navigation ──
  const [currentPage, setCurrentPage] = useState<
    'home' | 'discover' | 'write' | 'article' | 'profile'
  >('home')
  const [selectedArticle, setSelectedArticle] = useState<ArticleData | null>(
    null
  )

  // ── Sample Data Toggle ──
  const [showSampleData, setShowSampleData] = useState(false)

  // ── Home Feed ──
  const [recommendations, setRecommendations] = useState<Recommendation[]>([])
  const [activeFilter, setActiveFilter] = useState('For You')
  const [isLoadingRecs, setIsLoadingRecs] = useState(false)
  const [feedError, setFeedError] = useState('')

  // ── Editor ──
  const [editorTitle, setEditorTitle] = useState('')
  const [editorSubtitle, setEditorSubtitle] = useState('')
  const [editorContent, setEditorContent] = useState('')
  const [isAssisting, setIsAssisting] = useState(false)
  const [assistAction, setAssistAction] = useState('')

  // ── Share Modal ──
  const [showShareModal, setShowShareModal] = useState(false)
  const [generatedTweet, setGeneratedTweet] = useState('')
  const [tweetCharCount, setTweetCharCount] = useState(0)
  const [isGeneratingTweet, setIsGeneratingTweet] = useState(false)
  const [isPostingTweet, setIsPostingTweet] = useState(false)
  const [tweetPostStatus, setTweetPostStatus] = useState('')
  const [tweetPosted, setTweetPosted] = useState(false)
  const [tweetCopied, setTweetCopied] = useState(false)

  // ── UI ──
  const [searchOpen, setSearchOpen] = useState(false)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)
  const [showActivityPanel, setShowActivityPanel] = useState(false)

  // ── Agent Activity ──
  const [sessionId, setSessionId] = useState<string | null>(null)
  const agentActivity = useLyzrAgentEvents(sessionId)

  // ── Fetch Recommendations ──
  const fetchRecommendations = useCallback(
    async (filter: string) => {
      setIsLoadingRecs(true)
      setFeedError('')
      setActiveAgentId(RECOMMENDATION_ID)
      agentActivity.setProcessing(true)

      try {
        const msg = JSON.stringify({
          interests: ['Technology', 'Design'],
          current_filter: filter,
        })
        const result = await callAIAgent(msg, RECOMMENDATION_ID)

        if (result?.session_id) {
          setSessionId(result.session_id)
        }

        if (result?.success) {
          const data = parseAgentResult(result?.response?.result)
          const recs = Array.isArray(data?.recommendations)
            ? data.recommendations
            : []
          setRecommendations(recs)
          if (recs.length === 0) {
            setFeedError('No recommendations returned. Try refreshing.')
          }
        } else {
          setFeedError(
            result?.error ?? 'Failed to fetch recommendations.'
          )
        }
      } catch {
        setFeedError('Network error fetching recommendations.')
      } finally {
        setIsLoadingRecs(false)
        setActiveAgentId(null)
        agentActivity.setProcessing(false)
      }
    },
    [agentActivity]
  )

  // ── Auto-fetch on mount ──
  const hasLoadedRef = useRef(false)
  useEffect(() => {
    if (!hasLoadedRef.current) {
      hasLoadedRef.current = true
      fetchRecommendations('For You')
    }
  }, [fetchRecommendations])

  // ── AI Assist (Writing) ──
  const handleAIAssist = useCallback(
    async (action: string, text: string, start: number, end: number) => {
      if (!text.trim()) return
      setIsAssisting(true)
      setAssistAction(action)
      setActiveAgentId(WRITING_ASSISTANT_ID)
      agentActivity.setProcessing(true)

      try {
        const msg = JSON.stringify({ action, text })
        const result = await callAIAgent(msg, WRITING_ASSISTANT_ID)

        if (result?.session_id) {
          setSessionId(result.session_id)
        }

        if (result?.success) {
          const data = parseAgentResult(result?.response?.result)
          const enhanced = data?.enhanced_text ?? ''
          if (enhanced) {
            setEditorContent(
              (prev) => prev.slice(0, start) + enhanced + prev.slice(end)
            )
          }
        }
      } catch {
        // Silent fail
      } finally {
        setIsAssisting(false)
        setAssistAction('')
        setActiveAgentId(null)
        agentActivity.setProcessing(false)
      }
    },
    [agentActivity]
  )

  // ── Generate Tweet ──
  const handleGenerateTweet = useCallback(async () => {
    if (!selectedArticle) return
    setIsGeneratingTweet(true)
    setTweetPostStatus('')
    setTweetPosted(false)
    setActiveAgentId(SOCIAL_SHARE_ID)
    agentActivity.setProcessing(true)

    try {
      const msg = JSON.stringify({
        action: 'generate',
        article_title: selectedArticle.title,
        article_content: (selectedArticle.content ?? '').slice(0, 500),
      })
      const result = await callAIAgent(msg, SOCIAL_SHARE_ID)

      if (result?.session_id) {
        setSessionId(result.session_id)
      }

      if (result?.success) {
        const data = parseAgentResult(result?.response?.result)
        const tweet = data?.tweet_text ?? ''
        const charCount = data?.character_count ?? tweet.length
        setGeneratedTweet(tweet)
        setTweetCharCount(charCount)
        setShowShareModal(true)
      }
    } catch {
      // Silent fail
    } finally {
      setIsGeneratingTweet(false)
      setActiveAgentId(null)
      agentActivity.setProcessing(false)
    }
  }, [selectedArticle, agentActivity])

  // ── Post Tweet ──
  const handlePostTweet = useCallback(async () => {
    if (!selectedArticle || !generatedTweet) return
    setIsPostingTweet(true)
    setTweetPostStatus('')
    setActiveAgentId(SOCIAL_SHARE_ID)
    agentActivity.setProcessing(true)

    try {
      const msg = JSON.stringify({
        action: 'post',
        article_title: selectedArticle.title,
        article_content: (selectedArticle.content ?? '').slice(0, 500),
        tweet_text: generatedTweet,
      })
      const result = await callAIAgent(msg, SOCIAL_SHARE_ID)

      if (result?.session_id) {
        setSessionId(result.session_id)
      }

      if (result?.success) {
        const data = parseAgentResult(result?.response?.result)
        setTweetPosted(data?.posted === true)
        setTweetPostStatus(data?.post_status ?? 'Tweet posted.')
      } else {
        setTweetPostStatus('Failed to post tweet.')
      }
    } catch {
      setTweetPostStatus('Network error posting tweet.')
    } finally {
      setIsPostingTweet(false)
      setActiveAgentId(null)
      agentActivity.setProcessing(false)
    }
  }, [selectedArticle, generatedTweet, agentActivity])

  // ── Copy Tweet ──
  const handleCopyTweet = useCallback(() => {
    if (generatedTweet) {
      navigator.clipboard.writeText(generatedTweet).catch(() => {})
      setTweetCopied(true)
      setTimeout(() => setTweetCopied(false), 2000)
    }
  }, [generatedTweet])

  // ── Navigate to Article ──
  const handleArticleClick = useCallback(
    (article: ArticleData | Recommendation) => {
      const a: ArticleData = {
        id: (article as any)?.id ?? `article-${String(Date.now())}`,
        title: (article as any)?.title ?? 'Untitled',
        subtitle: (article as any)?.subtitle ?? '',
        excerpt: (article as any)?.excerpt ?? '',
        topic: (article as any)?.topic ?? '',
        author_name: (article as any)?.author_name ?? 'Unknown',
        read_time: (article as any)?.read_time ?? '',
        clap_count: (article as any)?.clap_count ?? 0,
        date: (article as any)?.date ?? 'Feb 2026',
        content:
          (article as any)?.content ?? (article as any)?.excerpt ?? '',
        relevance_reason: (article as any)?.relevance_reason ?? '',
      }
      setSelectedArticle(a)
      setCurrentPage('article')
      window.scrollTo(0, 0)
    },
    []
  )

  // ── Sample data for editor ──
  const sampleTitleRef = useRef('The Unexpected Geometry of Urban Gardens')
  useEffect(() => {
    if (showSampleData && !editorTitle) {
      setEditorTitle(sampleTitleRef.current)
      setEditorSubtitle('How city dwellers are reimagining green space')
      setEditorContent(
        'In the narrow alleys between apartment buildings, where sunlight arrives for only two hours each afternoon, something remarkable is growing. Urban gardens are not new, but the way we think about them is changing fundamentally.\n\nThe modern urban garden is less about food production and more about spatial philosophy. How do you create the feeling of abundance in a space the size of a parking spot? How do you make a rooftop feel like a meadow? These are design questions as much as horticultural ones.\n\nLandscape architects are increasingly turning to geometric principles borrowed from Islamic garden design, where limited water and harsh climates forced centuries of innovation in spatial efficiency. The result is a new vocabulary of urban greenery that prioritizes experience over acreage.'
      )
    } else if (!showSampleData && editorTitle === sampleTitleRef.current) {
      setEditorTitle('')
      setEditorSubtitle('')
      setEditorContent('')
    }
  }, [showSampleData, editorTitle])

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Keyframe animations injected as a global style element */}
      <div
        dangerouslySetInnerHTML={{
          __html: `<style>@keyframes fadeSlideUp{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}}</style>`,
        }}
      />

      <SiteHeader
        currentPage={currentPage}
        setCurrentPage={setCurrentPage}
        searchOpen={searchOpen}
        setSearchOpen={setSearchOpen}
      />

      {/* Sample Data Toggle */}
      <div className="fixed top-20 right-4 z-30 flex items-center gap-2 bg-card border px-3 py-1.5">
        <span className="text-xs text-muted-foreground">Sample Data</span>
        <button
          onClick={() => setShowSampleData(!showSampleData)}
          className={`relative w-9 h-5 transition-colors ${showSampleData ? 'bg-[hsl(0,80%,45%)]' : 'bg-muted'}`}
          aria-label="Toggle sample data"
        >
          <span
            className={`absolute top-0.5 w-4 h-4 bg-white border transition-transform ${showSampleData ? 'translate-x-4' : 'translate-x-0.5'}`}
          />
        </button>
      </div>

      {/* Page Content */}
      <main>
        {currentPage === 'home' && (
          <HomeFeed
            recommendations={recommendations}
            isLoadingRecs={isLoadingRecs}
            activeFilter={activeFilter}
            setActiveFilter={setActiveFilter}
            onRefresh={fetchRecommendations}
            onArticleClick={handleArticleClick}
            showSampleData={showSampleData}
            errorMessage={feedError}
          />
        )}

        {currentPage === 'article' && selectedArticle && (
          <ArticleView
            article={selectedArticle}
            onBack={() => setCurrentPage('home')}
            onGenerateTweet={handleGenerateTweet}
            isGeneratingTweet={isGeneratingTweet}
          />
        )}

        {currentPage === 'write' && (
          <WriteEditor
            editorTitle={editorTitle}
            setEditorTitle={setEditorTitle}
            editorSubtitle={editorSubtitle}
            setEditorSubtitle={setEditorSubtitle}
            editorContent={editorContent}
            setEditorContent={setEditorContent}
            onAIAssist={handleAIAssist}
            isAssisting={isAssisting}
            assistAction={assistAction}
            onPublish={() => {
              if (editorTitle.trim() && editorContent.trim()) {
                const newArticle: ArticleData = {
                  id: `new-${String(Date.now())}`,
                  title: editorTitle,
                  subtitle: editorSubtitle,
                  excerpt: editorContent.slice(0, 150) + '...',
                  topic: 'Personal',
                  author_name: USER_PROFILE.name,
                  read_time: `${Math.max(1, Math.ceil(editorContent.split(/\s+/).length / 250))} min read`,
                  clap_count: 0,
                  date: 'Feb 17, 2026',
                  content: editorContent,
                }
                setSelectedArticle(newArticle)
                setTimeout(() => setCurrentPage('article'), 1500)
              }
            }}
          />
        )}

        {currentPage === 'discover' && (
          <DiscoverPage onArticleClick={handleArticleClick} />
        )}

        {currentPage === 'profile' && (
          <ProfilePage onArticleClick={handleArticleClick} />
        )}
      </main>

      {/* Share Modal */}
      <Dialog open={showShareModal} onOpenChange={setShowShareModal}>
        <DialogContent className="sm:max-w-[500px] bg-card border">
          <DialogHeader>
            <DialogTitle className="font-serif tracking-tight flex items-center gap-2">
              <FiTwitter className="w-5 h-5 text-[hsl(0,80%,45%)]" />
              Share to Twitter
            </DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">
              Review and edit the generated tweet before posting.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <Textarea
              value={generatedTweet}
              onChange={(e) => {
                setGeneratedTweet(e.target.value)
                setTweetCharCount(e.target.value.length)
              }}
              rows={4}
              className="resize-none leading-relaxed"
            />
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>{tweetCharCount} / 280 characters</span>
              {tweetCharCount > 280 && (
                <span className="text-[hsl(0,80%,45%)]">
                  Exceeds character limit
                </span>
              )}
            </div>

            {tweetPostStatus && (
              <div
                className={`flex items-center gap-2 p-3 border text-sm ${tweetPosted ? 'text-foreground bg-secondary' : 'text-muted-foreground'}`}
              >
                {tweetPosted ? (
                  <FiCheck className="w-4 h-4 text-[hsl(0,80%,45%)]" />
                ) : (
                  <FiAlertCircle className="w-4 h-4" />
                )}
                {tweetPostStatus}
              </div>
            )}
          </div>

          <DialogFooter className="flex gap-2">
            <Button variant="outline" size="sm" onClick={handleCopyTweet}>
              {tweetCopied ? (
                <FiCheck className="w-3.5 h-3.5 mr-1.5" />
              ) : (
                <FiCopy className="w-3.5 h-3.5 mr-1.5" />
              )}
              {tweetCopied ? 'Copied' : 'Copy'}
            </Button>
            <Button
              onClick={handlePostTweet}
              disabled={
                isPostingTweet ||
                !generatedTweet.trim() ||
                tweetCharCount > 280
              }
              className="bg-[hsl(0,80%,45%)] text-white hover:bg-[hsl(0,80%,38%)]"
            >
              {isPostingTweet ? (
                <>
                  <FiLoader className="w-3.5 h-3.5 mr-1.5 animate-spin" />{' '}
                  Posting...
                </>
              ) : (
                <>
                  <FiTwitter className="w-3.5 h-3.5 mr-1.5" /> Post to
                  Twitter
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Agent Status */}
      <div className="fixed bottom-16 md:bottom-4 left-4 z-30 w-72">
        <AgentStatusFooter
          activeAgentId={activeAgentId}
          showActivityPanel={showActivityPanel}
          setShowActivityPanel={setShowActivityPanel}
          agentActivity={agentActivity}
        />
      </div>
    </div>
  )
}
