export default function BrandLogo({ dark = false, size = 'md' }) {
  const dims = size === 'sm' ? 'h-8 w-8' : size === 'lg' ? 'h-12 w-12' : 'h-10 w-10'
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div
        className={`${dims} relative flex items-center justify-center rounded-2xl bg-gradient-to-br from-[#228B22] to-[#145814] shadow-md shadow-[#228B22]/25`}
      >
        <svg viewBox="0 0 36 36" fill="none" className="h-6 w-6">
          <path
            d="M8 18C8 11.5 13 7 24.5 6.5C25 18 20.5 23 14 23C10.5 23 8 20.8 8 18Z"
            fill="#86efac"
          />
          <path
            d="M11 22.5C14.5 18 19.5 13 24 8"
            stroke="#145814"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <path
            d="M9 21.5H27L24.8 29C24.5 30 23.6 30.7 22.5 30.7H13.5C12.4 30.7 11.5 30 11.2 29L9 21.5Z"
            fill="#FFFFFF"
            fillOpacity="0.95"
          />
          <path
            d="M14 21.5C14 19.2 15.8 17.5 18 17.5C20.2 17.5 22 19.2 22 21.5"
            stroke="#FF9800"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      </div>
      <div className="leading-none">
        <div
          className={`font-extrabold tracking-tight ${
            size === 'sm' ? 'text-base' : 'text-lg'
          } ${dark ? 'text-white' : 'text-[#172817]'}`}
        >
          NAMMA <span className={dark ? 'text-[#86efac]' : 'text-[#228B22]'}>FARMER</span>
        </div>
        <div
          className={`text-[10px] font-semibold tracking-wider uppercase mt-0.5 ${
            dark ? 'text-emerald-200/80' : 'text-[#228B22]/80'
          }`}
        >
          Farm Fresh Daily
        </div>
      </div>
    </div>
  )
}
