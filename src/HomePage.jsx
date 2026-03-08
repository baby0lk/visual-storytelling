import { useNavigate } from 'react-router-dom'

const PAGE_OPTIONS = [
  { label: 'Single Page', value: '1', color: '#B4D4F8' },
  { label: 'Double Page', value: '2', color: '#F8B4C4' },
  { label: 'Triple Tale', value: '3', color: '#B8E186' },
  { label: 'Infinite Story', value: 'unlimited', color: '#C2A5CF' },
  { label: 'Grid Layout', value: 'grid', color: '#D9D9D9' },
]

export default function HomePage() {
  const navigate = useNavigate()

  return (
    <div className="min-h-screen bg-[#F7E88B] p-6">
      <div className="mx-auto max-w-5xl">
        <h1 className="mb-8 text-center text-4xl font-black tracking-tight text-black">
          How many pages is your story?
        </h1>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          {PAGE_OPTIONS.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => navigate(option.value === 'grid' ? '/canvas?pages=grid' : `/canvas?pages=${option.value}&layout=single`)}
              className="rounded-3xl border-[4px] border-black p-8 text-left shadow-[0_8px_0_rgba(0,0,0,1)] transition-transform hover:-translate-y-1 active:translate-y-1 active:shadow-none"
              style={{ backgroundColor: option.color }}
            >
              <div className="text-3xl font-black text-black">{option.label}</div>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
